import { EncryptJWT, importSPKI, type JWTPayload } from 'jose';

export interface ExternalCardPayload extends JWTPayload {
  number: string;
  cvc: string;
  exp_month: string;
  exp_year: string;
  card_holder: string;
}

export async function encryptCardInfo(
  cardInfo: ExternalCardPayload,
  pubKey: string,
): Promise<string> {
  const secret = await importSPKI(pubKey, 'RSA-OAEP-256');
  return new EncryptJWT(cardInfo)
    .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    .encrypt(secret);
}
