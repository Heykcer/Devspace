// Applied once, under a database transaction and advisory lock. Never use alter/force.
export const BASELINE_MODELS=Object.freeze(['User','Problem','Doc','Team','TeamMember','Schedule','Plan','Notification','ActivityLog','TypingSession','Project','AcademyProgress','UserProfile','Workspace','WorkspaceMember','WorkspacePage','WorkspacePagePolicy','WorkspaceRevision','WorkspaceComment','AccountSecurity','AccountToken','TrainingContest']);
export const REQUIRED_VERSION=3;
export async function migrate(db){
 await db.transaction(async transaction=>{
  const opts={transaction};
  await db.query('SELECT pg_advisory_xact_lock(64219032)',opts);
  await db.query('CREATE TABLE IF NOT EXISTS devspace_schema_versions (version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',opts);
  const [rows]=await db.query('SELECT version FROM devspace_schema_versions ORDER BY version',opts);
  const versions=new Set(rows.map(r=>r.version));
  if(rows.some(r=>r.version>REQUIRED_VERSION))throw Error('Database is newer than this application');
  if(!versions.has(1)){
   // Adopt existing Patch 4 tables, or create missing tables on a new installation.
   for(const name of BASELINE_MODELS){if(!db.models[name])throw Error(`Missing baseline model ${name}`);await db.models[name].sync(opts);}
   // Refuse to silently mark an incomplete legacy schema as migrated.
   for(const name of BASELINE_MODELS){const model=db.models[name];const columns=await db.getQueryInterface().describeTable(model.getTableName(),opts);for(const [key,attr] of Object.entries(model.rawAttributes))if(!columns[attr.field||key])throw Error(`Missing legacy column ${model.tableName}.${attr.field||key}; repair schema before retrying`);}
   await db.query('INSERT INTO devspace_schema_versions(version) VALUES (1)',opts);
  }
  if(!versions.has(2)){
   await db.query('CREATE TABLE IF NOT EXISTS devspace_rate_buckets (bucket_key text PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL)',opts);
   await db.query('CREATE INDEX IF NOT EXISTS devspace_rate_expiry ON devspace_rate_buckets(expires_at)',opts);
   await db.query('INSERT INTO devspace_schema_versions(version) VALUES (2)',opts);
  }
  if(!versions.has(3)){await db.models.AcademyCollection.sync(opts);await db.query('INSERT INTO devspace_schema_versions(version) VALUES (3)',opts);}
 });
}
export async function assertSchema(db){const [rows]=await db.query('SELECT version FROM devspace_schema_versions ORDER BY version');if(rows.length!==REQUIRED_VERSION||rows.some((r,i)=>r.version!==i+1))throw Error('Run npm run db:migrate with the correct application version');}
