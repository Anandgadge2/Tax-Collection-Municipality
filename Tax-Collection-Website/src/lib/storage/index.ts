import { getCloudinaryLoaderUrl, uploadToCloudinary } from "./cloudinary";

export type StorageProvider = "cloudinary";

export function getActiveStorageProvider(): StorageProvider {
  return "cloudinary";
}

export interface UnifiedUploadResponse {
  provider: StorageProvider;
  assetKey: string;
  url: string;
  bytes: number;
  format: string;
  simulated?: boolean;
}

export async function uploadMunicipalAsset(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<UnifiedUploadResponse> {
  const res = await uploadToCloudinary(fileBuffer, fileName, mimeType);
  return {
    provider: "cloudinary",
    assetKey: res.publicId,
    url: res.secureUrl,
    bytes: res.bytes,
    format: res.format,
    simulated: res.simulated,
  };
}

export function resolveAssetLoaderUrl(assetKey: string): string {
  return getCloudinaryLoaderUrl(assetKey);
}
