const { normalizeUser } = require("../schemas/UserSchema");

function createUserModel(collection) {
  return {
    findAll() {
      return collection.find({}).sort({ _id: -1 }).toArray();
    },

    async create(input) {
      const user = normalizeUser(input);
      if (!user) return null;

      const result = await collection.insertOne(user);
      return { ...user, _id: result.insertedId };
    },

    deleteById(id) {
      return collection.deleteOne({ _id: id });
    },
  };
}

module.exports = { createUserModel };
