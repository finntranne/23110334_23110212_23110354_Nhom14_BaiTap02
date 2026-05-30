const Role = require("../models/Role");

const seedRoles = async () => {
    try {
        const roles = [
            { name: "Adimn" },
            { name: "User" },

        ];

        for (const role of roles) {
            const exists = await Role.findOne({
                name: role.name,
            });

            if (!exists) {
                await Role.create(role);
            }
        }

        console.log("Roles seeded successfully");
    } catch (error) {
        console.error("Seed roles error:", error);
    }
};

module.exports = seedRoles;