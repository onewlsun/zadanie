import crypto from "node:crypto";

export class MockSignatureProvider {
  async prepare(payload) {
    return { preparationId: crypto.randomUUID(), payloadHash: sha256(payload) };
  }

  async sign(payload, signerId) {
    const hash = sha256(payload);
    return {
      signatureBlob: Buffer.from(`MOCK:${signerId}:${hash}`).toString("base64"),
      certInfo: { subject: signerId, issuer: "Mock CA", notAfter: "2099-12-31" },
      hash,
    };
  }

  async verify(payload, signature) {
    return sha256(payload) === signature.hash;
  }
}

function sha256(payload) {
  return crypto.createHash("sha256").update(Buffer.isBuffer(payload) ? payload : JSON.stringify(payload)).digest("hex");
}
