import { NextResponse } from "next/server";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  resolveAssetLoaderUrl,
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
  const key = searchParams.get("key");

  if (key) {
    return NextResponse.json(
      {
        provider: "cloudinary",
        assetKey: key,
        loaderUrl: resolveAssetLoaderUrl(key),
      },
      { headers }
    );
  }

  const documents = await prisma.municipalDocument.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      uploadedByOfficer: {
        select: { name: true, employeeId: true },
      },
    },
  });

  return NextResponse.json(
    {
      provider: "cloudinary",
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
      folder: process.env.CLOUDINARY_UPLOAD_FOLDER || "civictax-municipal",
      documents,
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
    const title = String(formData.get("title") || "").trim();
    const category = String(
      formData.get("category") || "PROPERTY_DOCUMENT"
    ).trim();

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
      file.type || "application/octet-stream"
    );

    const document = await prisma.municipalDocument.create({
      data: {
        title: title || file.name,
        fileName: file.name,
        assetKey: uploaded.assetKey,
        url: uploaded.url,
        mimeType: file.type || "application/octet-stream",
        bytes: uploaded.bytes,
        category,
        uploadedByOfficerId: officer.officerId,
      },
      include: {
        uploadedByOfficer: {
          select: { name: true, employeeId: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        officerId: officer.officerId,
        actorType: "OFFICER",
        action: "MEDIA_ASSET_UPLOADED",
        entityType: "MunicipalDocument",
        entityId: document.id,
        details: {
          provider: "cloudinary",
          assetKey: uploaded.assetKey,
          url: uploaded.url,
          bytes: uploaded.bytes,
          simulated: Boolean(uploaded.simulated),
        },
      },
    });

    return NextResponse.json({ ...uploaded, document }, { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500, headers });
  }
}
