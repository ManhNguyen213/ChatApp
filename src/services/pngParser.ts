/**
 * PNG Character Card Parser
 * Extracts embedded character metadata from PNG tEXt chunks (SillyTavern / CharacterAI format).
 * Supports both V1 (plain JSON in "chara" chunk) and V2 (base64 JSON) formats.
 */

interface CharacterCardV1 {
  name?: string;
  description?: string;
  personality?: string;
  scenario?: string;
  first_mes?: string;
  mes_example?: string;
  system_prompt?: string;
  tags?: string[];
}

interface CharacterCardV2 {
  spec?: string;
  spec_version?: string;
  data?: CharacterCardV1 & {
    system_prompt?: string;
    post_history_instructions?: string;
    tags?: string[];
  };
}

export interface ParsedCharacterCard {
  name: string;
  description: string;
  personality: string;
  scenario: string;
  firstMessage: string;
  systemPrompt: string;
  tags: string[];
  avatarDataUrl: string;
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] << 24) |
    (buf[offset + 1] << 16) |
    (buf[offset + 2] << 8) |
    buf[offset + 3]
  ) >>> 0;
}

function decodeString(buf: Uint8Array): string {
  return new TextDecoder('latin1').decode(buf);
}

/**
 * Parse PNG chunks and extract tEXt keyword/value pairs.
 */
function extractPngTextChunks(buffer: ArrayBuffer): Record<string, string> {
  const data = new Uint8Array(buffer);
  const chunks: Record<string, string> = {};

  // PNG signature is 8 bytes
  let offset = 8;

  while (offset < data.length - 12) {
    const length = readUint32BE(data, offset);
    const typeBytes = data.slice(offset + 4, offset + 8);
    const type = String.fromCharCode(...typeBytes);
    const chunkData = data.slice(offset + 8, offset + 8 + length);

    if (type === 'tEXt' || type === 'zTXt') {
      // Find null separator between keyword and text
      const nullIdx = chunkData.indexOf(0);
      if (nullIdx !== -1) {
        const keyword = decodeString(chunkData.slice(0, nullIdx));
        // tEXt: raw text after null; zTXt: compressed (skip compression byte)
        const textData = type === 'tEXt'
          ? chunkData.slice(nullIdx + 1)
          : chunkData.slice(nullIdx + 2); // skip compression method byte
        const value = decodeString(textData);
        chunks[keyword] = value;
      }
    }

    // Next chunk: length(4) + type(4) + data(length) + crc(4)
    offset += 12 + length;
  }

  return chunks;
}

function parseCardData(raw: string): ParsedCharacterCard | null {
  try {
    // Try base64 decode first (V2 format)
    let jsonStr = raw;
    try {
      const decoded = atob(raw.trim());
      // Validate it looks like JSON
      if (decoded.trim().startsWith('{')) {
        jsonStr = decoded;
      }
    } catch {
      // Not base64, use raw
    }

    const parsed = JSON.parse(jsonStr) as CharacterCardV1 | CharacterCardV2;

    // Handle V2 format
    if ('spec' in parsed && parsed.data) {
      const d = parsed.data;
      return {
        name: d.name || 'Unknown',
        description: d.description || '',
        personality: d.personality || '',
        scenario: d.scenario || '',
        firstMessage: d.first_mes || '',
        systemPrompt: d.system_prompt || '',
        tags: d.tags || [],
        avatarDataUrl: '',
      };
    }

    // Handle V1 format
    const v1 = parsed as CharacterCardV1;
    return {
      name: v1.name || 'Unknown',
      description: v1.description || '',
      personality: v1.personality || '',
      scenario: v1.scenario || '',
      firstMessage: v1.first_mes || '',
      systemPrompt: v1.system_prompt || '',
      tags: v1.tags || [],
      avatarDataUrl: '',
    };
  } catch {
    return null;
  }
}

/**
 * Main parser: reads a PNG File and extracts character card metadata.
 * Returns null if no valid character card is found.
 */
export async function parsePngCharacterCard(file: File): Promise<ParsedCharacterCard | null> {
  const buffer = await file.arrayBuffer();
  const chunks = extractPngTextChunks(buffer);

  // SillyTavern stores data under "chara" key
  const raw = chunks['chara'] || chunks['Chara'] || chunks['character'];
  if (!raw) return null;

  const card = parseCardData(raw);
  if (!card) return null;

  // Convert the PNG to a data URL for the avatar
  const dataUrl = await fileToDataUrl(file);
  card.avatarDataUrl = dataUrl;

  return card;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
