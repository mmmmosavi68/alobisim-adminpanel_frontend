export interface RoleDto {
  id: number;
  nameEn: string;
  nameFa: string;
}

export interface UserSelectDto {
  id: string;
  userName: string;
  emailAddress?: string | null;
  phoneNumber?: string | null;
  phoneNumberConfirmed?: boolean | null;
  isActive: boolean;
  createdDate: string;
  lastLoginDate?: string | null;
  expireDate: string;
  firstName?: string | null;
  lastName?: string | null;
  fatherName?: string | null;
  nationalCode?: string | null;
  gender?: number | null;
  maritalStatus?: number | null;
  religion?: number | null;
  leftHanded?: number | null;
  nationality?: number | null;
  roles: RoleDto[];
}

export interface CreateUserDto {
  userName: string;
  phoneNumber: string;
  emailAddress?: string | null;
  firstName: string;
  lastName: string;
  fatherName?: string | null;
  nationalCode: string;
  gender?: number | null;
  maritalStatus?: number | null;
  religion?: number | null;
  leftHanded?: number | null;
  nationality?: number | null;
  password?: string | null;
  roleIds: number[];
  isActive: boolean;
  expireDate: string;
}

export interface UpdateUserDto {
  userName?: string | null;
  emailAddress?: string | null;
  phoneNumber?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fatherName?: string | null;
  nationalCode?: string | null;
  gender?: number | null;
  maritalStatus?: number | null;
  religion?: number | null;
  leftHanded?: number | null;
  nationality?: number | null;
  isActive?: boolean | null;
  expireDate?: string | null;
  roleIds?: number[] | null;
  password?: string | null;
}

export type UserSortField = "createdDate" | "userName" | "lastLoginDate" | "emailAddress";
export type SortDirection = "asc" | "desc";

export interface UserQuery {
  pageNumber: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
  roleId?: number | null;
  sortBy?: UserSortField;
  sortDirection?: SortDirection;
}

export interface UserAvailableMenuDto {
  id: string;
  menuTitle: string;
  parentId?: string | null;
  pageCode?: number | null;
  path?: string | null;
  icon?: string | null;
  showMenu: boolean;
}
