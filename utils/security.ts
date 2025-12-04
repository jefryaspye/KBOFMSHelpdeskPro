
// Static salt for key derivation (In a real enterprise app, this might be dynamic or user-provided)
// NOTE: This static APP_SECRET will ONLY be used if no user-provided passphrase is set in the session.
// This fallback is only for non-critical data or scenarios where passphrase is not provided,
// but for sensitive data (API keys), a passphrase is now strongly recommended/required.
const WEAK_FALLBACK_SECRET = "KBOFMS_WEAK_FALLBACK_SECRET_2025_HELPDESK_PRO";
const SESSION_PASSPHRASE_KEY = 'kbofms_session_passphrase'; // Key for sessionStorage

// Function to set the passphrase securely in session storage (not persistent)
export const setSessionPassphrase = (passphrase: string) => {
  sessionStorage.setItem(SESSION_PASSPHRASE_KEY, btoa(passphrase)); // Base64 encode to prevent direct inspection
};

// Function to retrieve the passphrase from session storage
const getSessionPassphrase = (): string | null => {
  const encoded = sessionStorage.getItem(SESSION_PASSPHRASE_KEY);
  return encoded ? atob(encoded) : null;
};

// Function to clear the passphrase from session storage on logout
export const clearSessionPassphrase = () => {
  sessionStorage.removeItem(SESSION_PASSPHRASE_KEY);
};

const getCryptoKey = async (): Promise<CryptoKey> => {
  const enc = new TextEncoder();
  
  // Prioritize user-provided session passphrase
  const userPassphrase = getSessionPassphrase();
  const secretToUse = userPassphrase || WEAK_FALLBACK_SECRET; // Use fallback if no user passphrase

  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(secretToUse),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("salty_salt_v2"), // Changed salt for v2 derivation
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
    console.error("Encryption failed:", e);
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
    console.error("Decryption failed:", e);
    // Return empty or original text if decryption fails (fallback)
    return "";
  }
};
