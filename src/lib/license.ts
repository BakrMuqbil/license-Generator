import nacl from "tweetnacl";

// المفتاح العام مطابق للمفتاح الموجود في تطبيق مدير موزعي الإنترنت.
const EXPECTED_PUBLIC_KEY_HEX =
  "70d0cf4fe12ae5bd4537f6cd6a36f057f53db91948cbfa0868aa453f15956b8a";

function decodeBase64(value: string): Uint8Array {
  const normalized = value.replace(/\s/g, "");
  const binary = atob(normalized);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Reads an Ed25519 PKCS#8 PEM and returns its 32-byte seed.
 * The uploaded PEM is handled locally and is never persisted or transmitted.
 */
export function readEd25519Seed(pem: string): Uint8Array {
  const match = pem.match(
    /^-----BEGIN PRIVATE KEY-----([\s\S]+?)-----END PRIVATE KEY-----\s*$/,
  );
  if (!match) {
    throw new Error("صيغة الملف غير صحيحة. المطلوب ملف PEM من نوع PRIVATE KEY.");
  }

  const der = decodeBase64(match[1]);
  // PKCS#8 Ed25519 OID: 06 03 2b 65 70. Reject other key algorithms.
  const oid = [0x06, 0x03, 0x2b, 0x65, 0x70];
  const hasEd25519Oid = der.some((value, index) =>
    oid.every((expected, offset) => der[index + offset] === expected),
  );
  if (!hasEd25519Oid || der.length < 32) {
    throw new Error("المفتاح ليس مفتاح Ed25519 صالحًا.");
  }

  // In the PKCS#8 Ed25519 format used by the supplied key, the seed is the final 32 bytes.
  return der.slice(-32);
}

export function validatePrivateKey(seed: Uint8Array): Uint8Array {
  if (seed.length !== 32) throw new Error("طول المفتاح الخاص غير صحيح.");
  const keyPair = nacl.sign.keyPair.fromSeed(seed);
  if (toHex(keyPair.publicKey) !== EXPECTED_PUBLIC_KEY_HEX) {
    keyPair.secretKey.fill(0);
    throw new Error("هذا المفتاح لا يطابق تطبيق مدير موزعي الإنترنت.");
  }
  return keyPair.secretKey;
}

export function generateLicense(deviceId: string, secretKey: Uint8Array): string {
  const cleanDeviceId = deviceId.trim();
  if (!cleanDeviceId) throw new Error("أدخل معرف الجهاز أولًا.");
  if (secretKey.length !== 64) throw new Error("حمّل المفتاح الخاص الصحيح أولًا.");

  // Keep property names, order, and values identical to issue-license.cjs.
  const payload = {
    deviceId: cleanDeviceId,
    licenseId: createUuid(),
    product: "internet-reseller",
    type: "permanent",
  };

  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const signature = nacl.sign.detached(payloadBytes, secretKey);
  return `${toBase64Url(payloadBytes)}.${toBase64Url(signature)}`;
}

function createUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = toHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
