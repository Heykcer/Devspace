import { DataTypes } from "sequelize";
import { migrate, assertSchema } from "../migrations.mjs";
import { getSequelize } from "../db.js";

const sequelize = getSequelize();

export const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    username: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    displayName: { type: DataTypes.STRING(80), allowNull: false },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.STRING(40), defaultValue: "Member" },
    score: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  {
    tableName: "users",
    indexes: [{ unique: true, fields: ["username"] }, { fields: ["score"] }],
  }
);

export const Problem = sequelize.define(
  "Problem",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    platform: { type: DataTypes.STRING(40), allowNull: false, defaultValue: "ICPC" },
    topic: { type: DataTypes.STRING(60), allowNull: false, defaultValue: "DP" },
    difficulty: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "Medium" },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "Todo" },
    url: { type: DataTypes.STRING(300), defaultValue: "" },
    notes: { type: DataTypes.TEXT, defaultValue: "" },
  },
  {
    tableName: "problems",
    indexes: [{ fields: ["userId", "status", "platform", "topic"] }, { fields: ["createdAt"] }],
  }
);

export const Doc = sequelize.define(
  "Doc",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    lastEditedBy: { type: DataTypes.STRING(40), allowNull: false },
    title: { type: DataTypes.STRING(180), allowNull: false },
    category: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "docs" },
    tags: { type: DataTypes.STRING(200), defaultValue: "" },
    content: { type: DataTypes.TEXT, defaultValue: "" },
  },
  {
    tableName: "docs",
    indexes: [{ fields: ["category", "updatedAt"] }, { fields: ["userId"] }],
  }
);

export const Team = sequelize.define(
  "Team",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    track: { type: DataTypes.STRING(40), defaultValue: "ICPC" },
    createdBy: { type: DataTypes.UUID, allowNull: false },
  },
  {
    tableName: "teams",
    indexes: [{ unique: true, fields: ["name"] }],
  }
);

export const TeamMember = sequelize.define(
  "TeamMember",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    teamId: { type: DataTypes.UUID, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    role: { type: DataTypes.STRING(30), defaultValue: "Member" },
  },
  {
    tableName: "team_members",
    indexes: [{ unique: true, fields: ["teamId", "userId"] }, { fields: ["userId"] }],
  }
);

export const Schedule = sequelize.define(
  "Schedule",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    category: { type: DataTypes.STRING(40), defaultValue: "Contest" },
    scheduledAt: { type: DataTypes.DATE, allowNull: false },
    notes: { type: DataTypes.TEXT, defaultValue: "" },
  },
  {
    tableName: "schedules",
    indexes: [{ fields: ["userId", "scheduledAt"] }],
  }
);

export const Plan = sequelize.define(
  "Plan",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    status: { type: DataTypes.STRING(20), defaultValue: "Active" },
    progress: { type: DataTypes.INTEGER, defaultValue: 0 },
    milestones: { type: DataTypes.JSONB, defaultValue: [] },
  },
  {
    tableName: "plans",
    indexes: [{ fields: ["userId", "status"] }],
  }
);

export const Notification = sequelize.define(
  "Notification",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    message: { type: DataTypes.STRING(300), allowNull: false },
    isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  },
  {
    tableName: "notifications",
    indexes: [{ fields: ["userId", "isRead", "createdAt"] }],
  }
);

export const ActivityLog = sequelize.define(
  "ActivityLog",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    username: { type: DataTypes.STRING(40), allowNull: false },
    action: { type: DataTypes.STRING(60), allowNull: false },
    target: { type: DataTypes.STRING(180), allowNull: false },
  },
  {
    tableName: "activity_logs",
    indexes: [{ fields: ["createdAt", "userId"] }],
  }
);

export const TypingSession = sequelize.define(
  "TypingSession",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    mode: { type: DataTypes.STRING(30), allowNull: false },
    wpm: { type: DataTypes.INTEGER, allowNull: false },
    accuracy: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: "typing_sessions",
    indexes: [{ fields: ["userId", "createdAt"] }],
  }
);

let ready;
export async function ensureDbReady() {
  if (!ready) ready = (process.env.NODE_ENV==='production'?assertSchema(sequelize):migrate(sequelize)).catch(error => { ready = undefined; throw error; });
  return ready;
}

export const Project = sequelize.define("Project", {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  userId:{type:DataTypes.UUID,allowNull:false},
  title:{type:DataTypes.STRING(160),allowNull:false},
  category:{type:DataTypes.STRING(30),allowNull:false},
  description:{type:DataTypes.TEXT,defaultValue:""},
  repoUrl:{type:DataTypes.STRING(300),defaultValue:""},
  techStack:{type:DataTypes.STRING(200),defaultValue:""},
  sdlcPhase:{type:DataTypes.STRING(30),defaultValue:"Discovery"},
  archived:{type:DataTypes.BOOLEAN,defaultValue:false},
  teamId:{type:DataTypes.UUID,allowNull:true},
  tasks:{type:DataTypes.JSONB,defaultValue:[]},
}, {tableName:"projects",indexes:[{fields:["userId","createdAt"]},{fields:["teamId","archived"]}]});

export const ProjectMember = sequelize.define("ProjectMember", {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  projectId:{type:DataTypes.UUID,allowNull:false},
  userId:{type:DataTypes.UUID,allowNull:false},
  role:{type:DataTypes.STRING(20),allowNull:false,defaultValue:"member"},
}, {tableName:"project_members",indexes:[{unique:true,fields:["projectId","userId"]},{fields:["userId"]}]});

export const AcademyProgress = sequelize.define('AcademyProgress', {
  userId:{type:DataTypes.UUID,primaryKey:true,allowNull:false},
  itemId:{type:DataTypes.STRING(100),primaryKey:true,allowNull:false},
  status:{type:DataTypes.STRING(20),allowNull:false},
  notes:{type:DataTypes.TEXT,defaultValue:''},
  reviewAt:{type:DataTypes.DATE,allowNull:true},
}, {tableName:'academy_progress',indexes:[{fields:['userId','reviewAt']}]});

// Separate additive table: existing accounts and learning records remain intact.
export const UserProfile = sequelize.define("UserProfile", {
  userId: {type:DataTypes.UUID,primaryKey:true,references:{model:"users",key:"id"},onDelete:"CASCADE"},
  email: {type:DataTypes.STRING(254),allowNull:false,unique:true},
  educationStatus: {type:DataTypes.STRING(20),allowNull:false},
  institution: {type:DataTypes.STRING(160),defaultValue:""},
  institutionDomain: {type:DataTypes.STRING(253),defaultValue:""},
  country: {type:DataTypes.STRING(80),defaultValue:""},
  degree: {type:DataTypes.STRING(80),defaultValue:""},
  branch: {type:DataTypes.STRING(100),defaultValue:""},
  startYear: {type:DataTypes.STRING(4),defaultValue:""},
  graduationYear: {type:DataTypes.STRING(4),defaultValue:""},
  codeforcesHandle: {type:DataTypes.STRING(40),defaultValue:""},
  leetcodeHandle: {type:DataTypes.STRING(60),defaultValue:""},
}, {tableName:"user_profiles"});

export const Workspace = sequelize.define('Workspace', {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  ownerId:{type:DataTypes.UUID,allowNull:false,references:{model:'users',key:'id'}},
  name:{type:DataTypes.STRING(100),allowNull:false},
}, {tableName:'workspaces'});
export const WorkspaceMember = sequelize.define('WorkspaceMember', {
  workspaceId:{type:DataTypes.UUID,primaryKey:true,references:{model:'workspaces',key:'id'},onDelete:'CASCADE'},
  userId:{type:DataTypes.UUID,primaryKey:true,references:{model:'users',key:'id'},onDelete:'CASCADE'},
  role:{type:DataTypes.ENUM('editor','viewer'),allowNull:false},
  accepted:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false},
}, {tableName:'workspace_members'});
export const WorkspacePage = sequelize.define('WorkspacePage', {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  workspaceId:{type:DataTypes.UUID,allowNull:false,references:{model:'workspaces',key:'id'},onDelete:'CASCADE'},
  parentId:{type:DataTypes.UUID,allowNull:true,references:{model:'workspace_pages',key:'id'}},
  title:{type:DataTypes.STRING(180),allowNull:false},
  blocks:{type:DataTypes.JSONB,allowNull:false,defaultValue:[]},
  version:{type:DataTypes.INTEGER,allowNull:false,defaultValue:1},
  trashed:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false},
  legacyId:{type:DataTypes.UUID,allowNull:true},
}, {tableName:'workspace_pages',indexes:[{fields:['workspaceId','parentId']},{unique:true,fields:['workspaceId','legacyId']}]});

// Additive collaboration tables; no changes to existing page or membership columns.
export const WorkspacePagePolicy = sequelize.define('WorkspacePagePolicy', {
 pageId:{type:DataTypes.UUID,primaryKey:true,references:{model:'workspace_pages',key:'id'},onDelete:'CASCADE'},
 editScope:{type:DataTypes.STRING(12),allowNull:false,defaultValue:'editors'},
 commentScope:{type:DataTypes.STRING(12),allowNull:false,defaultValue:'members'},
 memberRestrictions:{type:DataTypes.JSONB,allowNull:false,defaultValue:{}},
}, {tableName:'workspace_page_policies'});
export const WorkspaceRevision = sequelize.define('WorkspaceRevision', {
 pageId:{type:DataTypes.UUID,primaryKey:true,references:{model:'workspace_pages',key:'id'},onDelete:'CASCADE'},
 version:{type:DataTypes.INTEGER,primaryKey:true},
 authorId:{type:DataTypes.UUID,allowNull:false},
 title:{type:DataTypes.STRING(180),allowNull:false},
 blocks:{type:DataTypes.JSONB,allowNull:false},
 trashed:{type:DataTypes.BOOLEAN,allowNull:false},
}, {tableName:'workspace_revisions'});
export const WorkspaceComment = sequelize.define('WorkspaceComment', {
 id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
 pageId:{type:DataTypes.UUID,allowNull:false,references:{model:'workspace_pages',key:'id'},onDelete:'CASCADE'},
 authorId:{type:DataTypes.UUID,allowNull:false},
 authorName:{type:DataTypes.STRING(40),allowNull:false},
 text:{type:DataTypes.TEXT,allowNull:false},
 resolved:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false},
}, {tableName:'workspace_comments',indexes:[{fields:['pageId','createdAt']}]});

// Additive security and training tables; existing accounts are preserved.
export const AccountSecurity = sequelize.define('AccountSecurity', {
 userId:{type:DataTypes.UUID,primaryKey:true,references:{model:'users',key:'id'},onDelete:'CASCADE'},
 verifiedEmail:{type:DataTypes.STRING(254),allowNull:true},
}, {tableName:'account_security'});
export const AccountToken = sequelize.define('AccountToken', {
 userId:{type:DataTypes.UUID,primaryKey:true,references:{model:'users',key:'id'},onDelete:'CASCADE'},
 purpose:{type:DataTypes.STRING(12),primaryKey:true},
 digest:{type:DataTypes.STRING(64),allowNull:false,unique:true},
 email:{type:DataTypes.STRING(254),allowNull:false},
 expiresAt:{type:DataTypes.DATE,allowNull:false},
}, {tableName:'account_tokens'});
export const TrainingContest = sequelize.define('TrainingContest', {
 id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
 userId:{type:DataTypes.UUID,allowNull:false,references:{model:'users',key:'id'},onDelete:'CASCADE'},
 teamId:{type:DataTypes.UUID,allowNull:true,references:{model:'teams',key:'id'},onDelete:'CASCADE'},
 title:{type:DataTypes.STRING(160),allowNull:false},
 duration:{type:DataTypes.INTEGER,allowNull:false},
 startedAt:{type:DataTypes.DATE,allowNull:false},
 finishedAt:{type:DataTypes.DATE,allowNull:true},
 problemIds:{type:DataTypes.JSONB,allowNull:false},
 attempts:{type:DataTypes.JSONB,allowNull:false,defaultValue:{}},
 retrospective:{type:DataTypes.TEXT,allowNull:false,defaultValue:''},
}, {tableName:'training_contests',indexes:[{fields:['userId','createdAt']},{fields:['teamId','createdAt']}]});

export const AcademyCollection=sequelize.define('AcademyCollection',{
 id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
 userId:{type:DataTypes.UUID,allowNull:false,references:{model:'users',key:'id'},onDelete:'CASCADE'},
 title:{type:DataTypes.STRING(100),allowNull:false},
 items:{type:DataTypes.JSONB,allowNull:false,defaultValue:[]},
},{tableName:'academy_collections',indexes:[{fields:['userId','createdAt']}]});

// Universal Academy catalog. Existing AcademyProgress remains unchanged.
const catalogId=()=> ({type:DataTypes.STRING(100),primaryKey:true});
const catalogTitle=()=> ({type:DataTypes.STRING(160),allowNull:false});
const catalogPosition=()=> ({type:DataTypes.INTEGER,allowNull:false,defaultValue:0});
const catalogPublished=()=> ({type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false});
export const AcademyTrack=sequelize.define('AcademyTrack',{id:catalogId(),title:catalogTitle(),position:catalogPosition(),published:catalogPublished()},{tableName:'academy_tracks'});
export const AcademyPath=sequelize.define('AcademyPath',{id:catalogId(),trackId:{type:DataTypes.STRING(100),allowNull:false,references:{model:'academy_tracks',key:'id'}},title:catalogTitle(),position:catalogPosition(),published:catalogPublished()},{tableName:'academy_paths',indexes:[{fields:['trackId','position']}]});
export const AcademyCourse=sequelize.define('AcademyCourse',{id:catalogId(),title:catalogTitle(),description:{type:DataTypes.TEXT,allowNull:false,defaultValue:''},delivery:{type:DataTypes.STRING(30),allowNull:false,defaultValue:'native'},published:catalogPublished()},{tableName:'academy_courses'});
export const AcademyPathCourse=sequelize.define('AcademyPathCourse',{pathId:{type:DataTypes.STRING(100),primaryKey:true,references:{model:'academy_paths',key:'id'},onDelete:'CASCADE'},courseId:{type:DataTypes.STRING(100),primaryKey:true,references:{model:'academy_courses',key:'id'},onDelete:'CASCADE'},position:catalogPosition()},{tableName:'academy_path_courses'});
export const AcademyEnrollment=sequelize.define('AcademyEnrollment',{userId:{type:DataTypes.UUID,primaryKey:true,references:{model:'users',key:'id'},onDelete:'CASCADE'},courseId:{type:DataTypes.STRING(100),primaryKey:true,references:{model:'academy_courses',key:'id'}}},{tableName:'academy_enrollments'});

// Draft changes never overwrite the published snapshot until explicit publication.
export const AcademyCourseContent=sequelize.define('AcademyCourseContent',{courseId:{type:DataTypes.STRING(100),primaryKey:true,references:{model:'academy_courses',key:'id'},onDelete:'CASCADE'},draft:{type:DataTypes.JSONB,allowNull:false},snapshot:{type:DataTypes.JSONB,allowNull:true},version:{type:DataTypes.INTEGER,allowNull:false,defaultValue:0}},{tableName:'academy_course_contents'});
export const AcademyBankProblem=sequelize.define('AcademyBankProblem',{id:{type:DataTypes.STRING(120),primaryKey:true},platform:{type:DataTypes.STRING(40),allowNull:false},url:{type:DataTypes.STRING(500),allowNull:false,unique:true},title:catalogTitle(),source:{type:DataTypes.STRING(200),allowNull:false},difficulty:{type:DataTypes.STRING(20),allowNull:false}},{tableName:'academy_bank_problems'});
