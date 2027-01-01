import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { MenuPermissionDto } from "@/types/permissions";
import {
  buildMenuTree,
  fallbackMenus,
  filterMenuTree,
  flattenNavigableMenus,
  isActivePath,
  normalizePath,
  removeMenuRoot,
  type MenuNode,
} from "./menu-tree";
import {
  FAVORITES_STORAGE_KEY,
  MAX_FAVORITES,
  MAX_RECENT_ITEMS,
  RECENT_STORAGE_KEY,
  VISIBLE_RECENT_ITEMS,
  readStorageArray,
  writeStorageArray,
} from "./sidebar-storage";


const MENU_LABELS: Record<"en" | "ar", Record<string, string>> = {
  en: {
    "/dashboard": "Dashboard", "/users": "Users", "/groups": "Access Groups", "/roles": "Roles",
    "/menus": "Menus", "/codes": "Base Codes", "/audit-logs": "Audit Logs", "/sessions": "Sessions", "/api-test": "API Diagnostics",
    "/products": "Products", "/categories": "Categories", "/brands": "Brands", "/orders": "Orders", "/inventory": "Inventory", "/store-settings": "Store Settings",
    "/specifications": "Product Attributes", "/payments": "Payments", "/shipping": "Shipping Methods", "/coupons": "Coupons", "/promotions": "Discounts & Promotions", "/customers": "Customers", "/reviews": "Reviews", "/media": "Media Library", "/banners": "Banners & Sliders", "/featured": "Featured Items", "/articles": "Articles", "/newsletter": "Newsletter", "/notifications": "Notifications", "/requests": "Consultation Requests", "/faqs": "FAQs", "/reports": "Sales Reports", "/support": "Support Tickets",
    "مدیریت فروشگاه": "Store Management", "مدیریت محصولات": "Products", "مدیریت دسته‌بندی‌ها": "Categories", "مدیریت برندها": "Brands", "مدیریت ویژگی‌ها و مشخصات": "Product Attributes", "مدیریت سفارش‌ها": "Orders", "مدیریت انبار": "Inventory", "مدیریت پرداخت‌ها": "Payments", "مدیریت ارسال": "Shipping", "مدیریت کدهای تخفیف": "Coupons", "مدیریت تخفیف‌ها و جشنواره‌ها": "Discounts & Promotions", "مدیریت مشتریان": "Customers", "مدیریت دیدگاه‌ها": "Reviews", "مدیریت بنرها و اسلایدرها": "Banners & Sliders", "مدیریت مقالات": "Articles", "تنظیمات فروشگاه": "Store Settings", "گزارش‌های فروشگاه": "Sales Reports", "پشتیبانی": "Support", "رسانه‌ها": "Media", "خبرنامه": "Newsletter", "منتخب‌های صفحه اصلی": "Featured Items", "مدیریت درخواست‌های مشاوره": "Consultation Requests", "مدیریت سؤالات متداول": "FAQs", "اعلان‌های مشتریان": "Notifications",
  },
  ar: {
    "/dashboard": "لوحة المعلومات", "/users": "المستخدمون", "/groups": "مجموعات الصلاحيات", "/roles": "الأدوار",
    "/menus": "القوائم", "/codes": "الرموز الأساسية", "/audit-logs": "سجل التدقيق", "/sessions": "الجلسات", "/api-test": "تشخيص API",
    "/products": "المنتجات", "/categories": "الفئات", "/brands": "العلامات التجارية", "/orders": "الطلبات", "/inventory": "المخزون", "/store-settings": "إعدادات المتجر",
    "/specifications": "خصائص المنتجات", "/payments": "المدفوعات", "/shipping": "طرق الشحن", "/coupons": "القسائم", "/promotions": "الخصومات والعروض", "/customers": "العملاء", "/reviews": "التقييمات", "/media": "الوسائط", "/banners": "اللافتات والشرائح", "/featured": "العناصر المميزة", "/articles": "المقالات", "/newsletter": "النشرة البريدية", "/notifications": "الإشعارات", "/requests": "طلبات الاستشارة", "/faqs": "الأسئلة الشائعة", "/reports": "تقارير المبيعات", "/support": "تذاكر الدعم",
    "مدیریت فروشگاه": "إدارة المتجر", "مدیریت محصولات": "إدارة المنتجات", "مدیریت دسته‌بندی‌ها": "إدارة الفئات", "مدیریت برندها": "إدارة العلامات التجارية", "مدیریت ویژگی‌ها و مشخصات": "خصائص المنتجات", "مدیریت سفارش‌ها": "إدارة الطلبات", "مدیریت انبار": "إدارة المخزون", "مدیریت پرداخت‌ها": "إدارة المدفوعات", "مدیریت ارسال": "إدارة الشحن", "مدیریت کدهای تخفیف": "إدارة القسائم", "مدیریت تخفیف‌ها و جشنواره‌ها": "إدارة العروض والخصومات", "مدیریت مشتریان": "إدارة العملاء", "مدیریت دیدگاه‌ها": "إدارة التقييمات", "مدیریت بنرها و اسلایدرها": "إدارة اللافتات والشرائح", "مدیریت مقالات": "إدارة المقالات", "تنظیمات فروشگاه": "إعدادات المتجر", "گزارش‌های فروشگاه": "تقارير المتجر", "پشتیبانی": "الدعم الفني", "رسانه‌ها": "الوسائط", "خبرنامه": "النشرة البريدية", "منتخب‌های صفحه اصلی": "العناصر المميزة", "مدیریت درخواست‌های مشاوره": "طلبات الاستشارة", "مدیریت سؤالات متداول": "الأسئلة الشائعة", "اعلان‌های مشتریان": "الإشعارات",
  },
};

function localizeMenuItems(items: MenuPermissionDto[], locale: "fa" | "en" | "ar"): MenuPermissionDto[] {
  if (locale === "fa") return items;
  const labels = MENU_LABELS[locale];
  return items.map((item) => ({
    ...item,
    menuTitle: labels[item.link || ""] || labels[item.menuTitle] || item.menuTitle,
  }));
}

export function useSidebarMenu(onNavigate?: () => void) {
  const { locale } = useI18n();
  const { pathname } = useLocation();
  const { items, loading, failed, reload } = usePermissionContext();

  const [search, setSearch] = useState("");
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStorageArray(FAVORITES_STORAGE_KEY).slice(0, MAX_FAVORITES),
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readStorageArray(RECENT_STORAGE_KEY).slice(0, MAX_RECENT_ITEMS),
  );

  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    writeStorageArray(FAVORITES_STORAGE_KEY, favoriteIds.slice(0, MAX_FAVORITES));
  }, [favoriteIds]);

  useEffect(() => {
    writeStorageArray(RECENT_STORAGE_KEY, recentIds.slice(0, MAX_RECENT_ITEMS));
  }, [recentIds]);

  const menuTree = useMemo(() => {
    if (failed) {
      return fallbackMenus.map<MenuNode>((item) => ({
        id: item.id,
        parentId: null,
        menuTitle: locale === "fa" ? item.menuTitle : MENU_LABELS[locale][item.link] || item.enTitle,
        pageCode: null,
        version: null,
        controllerName: null,
        actionName: null,
        showMenu: true,
        icon: item.icon,
        link: item.link,
        children: [],
      }));
    }
    return removeMenuRoot(buildMenuTree(localizeMenuItems(items, locale)));
  }, [items, failed, locale]);

  const navigableMenus = useMemo(() => flattenNavigableMenus(menuTree), [menuTree]);
  const filteredMenus = useMemo(() => filterMenuTree(menuTree, search), [menuTree, search]);

  const favoriteMenus = useMemo(
    () =>
      favoriteIds
        .map((id) => navigableMenus.find((node) => node.id === id))
        .filter((node): node is MenuNode => Boolean(node)),
    [favoriteIds, navigableMenus],
  );

  const recentMenus = useMemo(
    () =>
      recentIds
        .map((id) => navigableMenus.find((node) => node.id === id))
        .filter((node): node is MenuNode => Boolean(node))
        .slice(0, VISIBLE_RECENT_ITEMS),
    [recentIds, navigableMenus],
  );

  const quickSearchResults = useMemo(() => {
    if (!quickSearch.trim()) return navigableMenus.slice(0, 8);
    return navigableMenus
      .filter((node) => matchesSearch(quickSearch, node.menuTitle))
      .slice(0, 10);
  }, [navigableMenus, quickSearch]);

  useEffect(() => {
    if (!pathname) return;

    const matched = [...navigableMenus]
      .sort((a, b) => normalizePath(b.link).length - normalizePath(a.link).length)
      .find((node) => isActivePath(pathname, node.link));

    if (!matched) return;

    const frameId = window.requestAnimationFrame(() => {
      setRecentIds((current) => {
        const next = [matched.id, ...current.filter((id) => id !== matched.id)].slice(
          0,
          MAX_RECENT_ITEMS,
        );
        if (current.length === next.length && current.every((id, i) => id === next[i])) {
          return current;
        }
        return next;
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [pathname, navigableMenus]);

  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuickSearchOpen((current) => !current);
        setQuickSearch("");
      }
      if (event.key === "Escape") {
        setQuickSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, []);

  function toggleExpanded(id: string) {
    setExpandedItems((current) => ({ ...current, [id]: !(current[id] ?? false) }));
  }

  function toggleFavorite(id: string) {
    setFavoriteIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_FAVORITES) return current;
      return [...current, id];
    });
  }

  function handleNavigate() {
    setQuickSearchOpen(false);
    setQuickSearch("");
    onNavigate?.();
  }

  return {
    locale,
    pathname,
    loading,
    failed,
    reload,
    search,
    setSearch,
    expandedItems,
    favoriteIds,
    favoriteMenus,
    recentMenus,
    filteredMenus,
    quickSearchOpen,
    setQuickSearchOpen,
    quickSearch,
    setQuickSearch,
    quickSearchResults,
    toggleExpanded,
    toggleFavorite,
    handleNavigate,
  };
}

export type SidebarMenuState = ReturnType<typeof useSidebarMenu>;
