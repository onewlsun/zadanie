export class MockVirusScanner {
  async scan() {
    return { status: "CLEAN" };
  }
}
