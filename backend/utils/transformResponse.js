/**
 * Transform Sequelize response to match frontend expectations
 * Converts: id → _id, senderRef → sender, chatRef → chat, photo → pic
 */
export const transformResponse = (data) => {
  if (!data) return data;

  // Handle Sequelize instances - convert to plain object first
  if (data && typeof data.toJSON === 'function') {
    data = data.toJSON();
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(item => transformResponse(item));
  }

  // Handle objects
  if (typeof data === 'object' && data !== null) {
    const transformed = {};

    for (const [key, value] of Object.entries(data)) {
      // Transform field names
      if (key === 'id') {
        transformed._id = value;
      } else if (key === 'senderRef') {
        transformed.sender = transformResponse(value);
      } else if (key === 'chatRef') {
        transformed.chat = transformResponse(value);
      } else if (key === 'photo') {
        transformed.pic = value;
        transformed.photo = value; // Keep both for compatibility
      } else if (key === 'groupAdminRef') {
        transformed.groupAdmin = transformResponse(value);
      } else if (key === 'latestMessageRef') {
        transformed.latestMessage = transformResponse(value);
      } else if (key === 'dataValues') {
        // Sequelize instances have dataValues
        Object.assign(transformed, transformResponse(value));
      } else if (key === 'users' && Array.isArray(value)) {
        // Transform users array
        transformed.users = value.map(user => transformResponse(user));
      } else if (typeof value === 'object' && value !== null) {
        // Recursively transform nested objects
        transformed[key] = transformResponse(value);
      } else {
        transformed[key] = value;
      }
    }

    // If this is a Sequelize instance, also copy _id from id if it exists
    if (data.id && !transformed._id) {
      transformed._id = data.id;
    }

    return transformed;
  }

  return data;
};

