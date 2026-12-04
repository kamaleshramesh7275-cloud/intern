const userSchema = {
  type: "object",
  required: ["name", "email", "age"],
  properties: {
    name: { type: "string", minLength: 1 },
    email: { type: "string", minLength: 1 },
    age: { type: "integer", minimum: 1, maximum: 120 },
    role: {
      type: "string",
      enum: ["student", "faculty", "admin"],
      default: "student",
    },
  },
};

function normalizeUser(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return null;
  }

  const { name, email, age } = input;
  const role =
    input.role === undefined
      ? userSchema.properties.role.default
      : input.role;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    !Number.isInteger(age) ||
    age < userSchema.properties.age.minimum ||
    age > userSchema.properties.age.maximum ||
    !userSchema.properties.role.enum.includes(role)
  ) {
    return null;
  }

  return { name: name.trim(), email: email.trim(), age, role };
}

module.exports = { userSchema, normalizeUser };
