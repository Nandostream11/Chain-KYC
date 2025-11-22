// Basic stub. For real OCR, call tesseract or Python script.
module.exports.runOCR = async function(fileBuffer) {
  // Return fake PAN for demo
  return { PAN: "ABCDE1234F", pan: "ABCDE1234F", name: "Demo User" };
};
