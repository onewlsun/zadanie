export const EdsSubjectType = Object.freeze({
  INDIVIDUAL: "INDIVIDUAL",
  INDIVIDUAL_ENTREPRENEUR: "INDIVIDUAL_ENTREPRENEUR",
  LEGAL_ENTITY: "LEGAL_ENTITY",
});

export class EdsProvider {
  async verify() {
    throw new Error("EDS provider implementation is not configured");
  }
}

export class MockEdsProvider {
  async verify({ certificate, signedChallenge }) {
    if (!certificate?.subjectId || !certificate?.subjectType || !signedChallenge) {
      const error = new Error("Invalid EDS credentials");
      error.statusCode = 401;
      throw error;
    }
    if (!Object.values(EdsSubjectType).includes(certificate.subjectType)) {
      const error = new Error("Unsupported EDS subject type");
      error.statusCode = 400;
      throw error;
    }
    return {
      verified: true,
      subjectId: certificate.subjectId,
      subjectType: certificate.subjectType,
      fullName: certificate.fullName ?? null,
      organizationName: certificate.organizationName ?? null,
      certificateSerial: certificate.certificateSerial ?? null,
    };
  }
}

export async function authenticateWithEds(provider, challenge, certificate) {
  return provider.verify({ certificate, signedChallenge: challenge });
}
