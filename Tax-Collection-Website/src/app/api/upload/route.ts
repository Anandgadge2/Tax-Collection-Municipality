import { NextResponse } from "next/server";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  getActiveStorageProvider,
  resolveAssetLoaderUrl,
  StorageProvider,
  uploadMunicipalAsset,
} from "@/lib/storage";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "upload:loader", {
    limit: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key") || "sample-property-doc";
  const provider =
    (searchParams.get("provider") as StorageProvider | null) ??
    getActiveStorageProvider();

  return NextResponse.json(
    {
      provider,
      assetKey: key,
      loaderUrl: resolveAssetLoaderUrl(key, provider),
    },
    { headers }
  );
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "upload:create", {
    limit: 20,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const targetProvider = formData.get("provider") as StorageProvider | null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a file to upload." },
        { status: 400, headers }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadMunicipalAsset(
      buffer,
      file.name,
      file.type || "application/octet-stream",
      targetProvider || undefined
    );

    await prisma.auditLog.create({
      data: {
        officerId: officer.officerId,
        actorType: "OFFICER",
        action: "MEDIA_ASSET_UPLOADED",
        entityType: "StorageAsset",
        entityId: uploaded.assetKey,
        details: {
          provider: uploaded.provider,
          url: uploaded.url,
          bytes: uploaded.bytes,
          simulated: Boolean(uploaded.simulated),
        },
      },
    });

    return NextResponse.json(uploaded, { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500, headers });
  }
}
