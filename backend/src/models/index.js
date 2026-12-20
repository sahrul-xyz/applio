import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import initUser from "./user.model.js";
import initRefreshToken from "./refresh-token.model.js";
import initApplication from "./application.model.js";
import initApplicationStatusHistory from "./status-history.model.js";
import initInterview from "./interview.model.js";
import initNote from "./note.model.js";
import initGoogleCalendarConnection from "./google-calendar-connection.model.js";
import initOAuthState from "./oauth-state.model.js";

const User = initUser(sequelize, DataTypes);
const RefreshToken = initRefreshToken(sequelize, DataTypes);
const Application = initApplication(sequelize, DataTypes);
const ApplicationStatusHistory = initApplicationStatusHistory(sequelize, DataTypes);
const Interview = initInterview(sequelize, DataTypes);
const Note = initNote(sequelize, DataTypes);
const GoogleCalendarConnection = initGoogleCalendarConnection(sequelize, DataTypes);
const OAuthState = initOAuthState(sequelize, DataTypes);

const cascade = { onDelete: "CASCADE", onUpdate: "CASCADE" };

User.hasMany(Application, { foreignKey: "user_id", ...cascade });
Application.belongsTo(User, { foreignKey: "user_id", ...cascade });

User.hasMany(RefreshToken, { foreignKey: "user_id", ...cascade });
RefreshToken.belongsTo(User, { foreignKey: "user_id", ...cascade });

User.hasOne(GoogleCalendarConnection, { foreignKey: "user_id", ...cascade });
GoogleCalendarConnection.belongsTo(User, { foreignKey: "user_id", ...cascade });

User.hasMany(OAuthState, { foreignKey: "user_id", ...cascade });
OAuthState.belongsTo(User, { foreignKey: "user_id", ...cascade });

Application.hasMany(Interview, { foreignKey: "application_id", ...cascade });
Interview.belongsTo(Application, { foreignKey: "application_id", ...cascade });

Application.hasMany(Note, { foreignKey: "application_id", ...cascade });
Note.belongsTo(Application, { foreignKey: "application_id", ...cascade });

Application.hasMany(ApplicationStatusHistory, { foreignKey: "application_id", ...cascade });
ApplicationStatusHistory.belongsTo(Application, { foreignKey: "application_id", ...cascade });

export {
  sequelize,
  User,
  RefreshToken,
  Application,
  ApplicationStatusHistory,
  Interview,
  Note,
  GoogleCalendarConnection,
  OAuthState,
};
