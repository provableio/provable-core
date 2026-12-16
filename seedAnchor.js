const crypto = require("crypto");

/**
 * Pure, zero-dependency Seed Anchor helpers for binding a server seed to an
 * external public randomness result (for example a future drand quicknet round
 * anchored on-chain via Trinity Cosmic Oracle or any compatible 32-byte beacon).
 *
 * Protocol:
 *   1. commitment = 0x + sha256(utf8(serverSeed))
 *   2. Anchor commitment before the external round exists.
 *   3. gameSeed   = HMAC-SHA256(key = utf8(serverSeed), message = lowercase 0x resultHash)
 */

const HEX32 = /^0x[0-9a-fA-F]{64}$/;

function commitServerSeed(serverSeed) {
  if (typeof serverSeed !== "string" || serverSeed.length === 0) {
    throw new TypeError("serverSeed must be a non-empty string");
  }
  return (
    "0x" +
    crypto.createHash("sha256").update(serverSeed, "utf8").digest("hex")
  );
}

function deriveAnchoredSeed(serverSeed, externalResultHash) {
  if (typeof serverSeed !== "string" || serverSeed.length === 0) {
    throw new TypeError("serverSeed must be a non-empty string");
  }
  if (typeof externalResultHash !== "string" || !HEX32.test(externalResultHash)) {
    throw new TypeError("externalResultHash must be a 0x-prefixed 32-byte hex string");
  }
  return crypto
    .createHmac("sha256", Buffer.from(serverSeed, "utf8"))
    .update(externalResultHash.toLowerCase(), "utf8")
    .digest("hex");
}

function verifyAnchoredSeed({
  serverSeed,
  externalResultHash,
  expectedCommitment,
  expectedGameSeed,
}) {
  const commitment = commitServerSeed(serverSeed);
  const gameSeed = deriveAnchoredSeed(serverSeed, externalResultHash);
  const commitmentMatch =
    expectedCommitment === undefined
      ? null
      : typeof expectedCommitment === "string" &&
        HEX32.test(expectedCommitment) &&
        commitment === expectedCommitment.toLowerCase();
  const gameSeedMatch =
    expectedGameSeed === undefined
      ? null
      : typeof expectedGameSeed === "string" &&
        gameSeed === expectedGameSeed.toLowerCase().replace(/^0x/, "");
  const hasCheck = commitmentMatch !== null || gameSeedMatch !== null;
  return {
    verified: hasCheck && (commitmentMatch ?? true) && (gameSeedMatch ?? true),
    commitment,
    gameSeed,
    commitmentMatch,
    gameSeedMatch,
  };
}

module.exports = {
  commitServerSeed,
  deriveAnchoredSeed,
  verifyAnchoredSeed,
};
