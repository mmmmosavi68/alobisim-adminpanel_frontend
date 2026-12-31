export interface MenuPermissionDto {
  id: string;
  menuTitle: string;
  parentId: string | null;
  pageCode: number | null;
  version: string | null;
  controllerName: string | null;
  actionName: string | null;
  showMenu: boolean;
  icon: string | null;
  link: string | null;
}
