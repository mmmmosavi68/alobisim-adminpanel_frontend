export interface MenuDto {
  id: string;
  menuTitle: string;
  parentId?: string | null;
  pageCode?: number | null;
  path?: string | null;
  version?: string | null;
  controllerName?: string | null;
  actionName?: string | null;
  showMenu?: boolean | null;
  cssClass?: string | null;
  icon?: string | null;
  link?: string | null;
  isActive: boolean;
}

export interface CreateMenuDto {
  menuTitle: string;
  parentId?: string | null;
  pageCode?: number | null;
  path?: string | null;
  version?: string | null;
  controllerName?: string | null;
  actionName?: string | null;
  showMenu?: boolean | null;
  cssClass?: string | null;
  icon?: string | null;
  link?: string | null;
  isActive: boolean;
}

export type UpdateMenuDto = CreateMenuDto;
