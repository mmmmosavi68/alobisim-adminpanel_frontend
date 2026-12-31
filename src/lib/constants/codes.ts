export const CODE_ROOT = { primaryCode: 0, subCode: 0 } as const;

export const CODE_GROUP_SUB_CODE = 0;

/**
 * Code groups used by the user form (read through `codes/groups/{primaryCode}/items`).
 * Verified against AloBisim DefaultData/Code.json.
 */
export const USER_CODE_GROUPS = {
  maritalStatus: 16,
  gender: 18,
  religion: 21,
  nationality: 23,
  leftHanded: 43,
} as const;
