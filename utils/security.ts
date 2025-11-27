
// Static salt for key derivation (In a real enterprise app, this might be dynamic or user-provided)
const APP_SECRET = "KBOFMS_SECURE_SALT_2025_HELPDESK_PRO";

const getCryptoKey = async () => {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(APP_SECRET),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("salty_salt"),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

export const encryptData = async (plainText: string): Promise<string> => {
  if (!plainText) return "";
  try {
    const key = await getCryptoKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plainText);

    const encrypted = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encoded
    );

    // Combine IV and data, then encode to Base64
    const combined = new Uint8Array(iv.length + new Uint8Array(encrypted).length);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);

    return btoa(String.fromCharCode(...combined));
  } catch (e) {
    console.error("Encryption failed", e);
    return "";
  }
};

export const decryptData = async (cipherText: string): Promise<string> => {
  if (!cipherText) return "";
  try {
    // Decode Base64
    const combined = new Uint8Array(
      atob(cipherText).split("").map((c) => c.charCodeAt(0))
    );

    // Extract IV (first 12 bytes)
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);

    const key = await getCryptoKey();
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      data
    );

    return new TextDecoder().decode(decrypted);
  } catch (e) {
    console.error("Decryption failed", e);
    // Return empty or original text if decryption fails (fallback)
    return "";
  }
};
