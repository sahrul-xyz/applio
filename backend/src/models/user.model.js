function parseJson(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export default function initUser(sequelize, DataTypes) {
  return sequelize.define(
    "User",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
      email_verified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      image: { type: DataTypes.TEXT, allowNull: true },
      about: { type: DataTypes.TEXT, allowNull: true },
      interests: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
          return parseJson(this.getDataValue("interests"), []);
        },
        set(value) {
          this.setDataValue(
            "interests",
            Array.isArray(value) && value.length > 0 ? JSON.stringify(value) : null
          );
        },
      },
      education: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
          return parseJson(this.getDataValue("education"), null);
        },
        set(value) {
          const clean = value
            ? {
                school: value.school || "",
                degree: value.degree || "",
                period: value.period || "",
              }
            : null;
          const hasValue = clean && (clean.school || clean.degree || clean.period);
          this.setDataValue("education", hasValue ? JSON.stringify(clean) : null);
        },
      },
      skills: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
          return parseJson(this.getDataValue("skills"), []);
        },
        set(value) {
          this.setDataValue(
            "skills",
            Array.isArray(value) && value.length > 0 ? JSON.stringify(value) : null
          );
        },
      },
    },
    {
      tableName: "users",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
