module.exports.verifyPAN = async function(pan) {
  const ok = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan || "");
  return { valid: ok, pan };
};
