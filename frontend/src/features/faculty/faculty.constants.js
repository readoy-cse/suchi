export const FACULTY_DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering" },
  { code: "EEE", name: "Electrical & Electronic Engineering" },
  { code: "SWE", name: "Software Engineering" },
  { code: "BBA", name: "Business Administration" },
  { code: "CE", name: "Civil Engineering" },
  { code: "ME", name: "Mechanical Engineering" },
  { code: "ENG", name: "English" },
  { code: "LAW", name: "Law" },
  { code: "ECO", name: "Economics" },
  { code: "ARCH", name: "Architecture" },
  { code: "AIS", name: "Accounting & Information Systems" },
  { code: "PHARM", name: "Pharmacy" },
];

export const DEPARTMENT_NAMES = Object.fromEntries(
  FACULTY_DEPARTMENTS.map((department) => [department.code, department.name]),
);

export const FACULTY_DESIGNATIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Assistant Professor (Study Leave)",
  "Senior Lecturer",
  "Senior Lecturer (Study Leave)",
  "Lecturer",
  "Lecturer (Study Leave)",
  "Adjunct Faculty",
];

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_DIMENSION = 360;
const MAX_DATA_URL_LENGTH = 380000;

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read the selected image file."));
    };
    image.src = objectUrl;
  });
}

export async function compressFacultyPhoto(file) {
  if (!file) return "";
  if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Please select a PNG, JPG, or WebP image.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Image file must be under 10 MB.");
  }

  const image = await loadImageElement(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width || 1, image.height || 1));
  const width = Math.max(1, Math.round((image.width || MAX_DIMENSION) * scale));
  const height = Math.max(1, Math.round((image.height || MAX_DIMENSION) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not process this image.");

  context.drawImage(image, 0, 0, width, height);

  let dataUrl = canvas.toDataURL("image/webp", 0.82);
  if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > MAX_DATA_URL_LENGTH) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  }
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.65);
  }
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error("Compressed photo is still too large. Choose a smaller image.");
  }

  return dataUrl;
}
