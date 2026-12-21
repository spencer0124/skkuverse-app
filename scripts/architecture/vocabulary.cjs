'use strict';

const DATA_ROLES = ['client', 'repository', 'store'];
const SERVICE_ROLE = 'service';
const PURE_ROLES = ['schema', 'rules', 'types', 'constants'];
const IMPURE_ROLES = [SERVICE_ROLE, ...DATA_ROLES];
const SINGLETON_ROLES = IMPURE_ROLES;
const NON_UI_ROLES = [...IMPURE_ROLES, ...PURE_ROLES];
const ROLES = [...NON_UI_ROLES, 'generated'];
const DOOR_ROLES = [SERVICE_ROLE, 'constants'];
const COMPONENT_PURE_ROLES = ['rules', 'constants'];

function roleFile(roles) {
  return new RegExp(`\\.(${roles.join('|')})\\.ts$`);
}

const BANNED_FOLDERS = ['hooks', 'utils', 'helpers', 'store', 'stores', 'services', 'lib', 'types', 'api', 'data'];

const HOOK_FILE = /^use[A-Z][A-Za-z0-9]*\.tsx?$/;

module.exports = {
  DATA_ROLES,
  SERVICE_ROLE,
  PURE_ROLES,
  IMPURE_ROLES,
  SINGLETON_ROLES,
  NON_UI_ROLES,
  ROLES,
  DOOR_ROLES,
  COMPONENT_PURE_ROLES,
  BANNED_FOLDERS,
  HOOK_FILE,
  roleFile,
};
