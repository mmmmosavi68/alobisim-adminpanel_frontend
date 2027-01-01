import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/constants/endpoints";
import type { PagedResult } from "@/types/api";
import type {
  AdminFaqDto,
  AdminRequestDto,
  ArticleCategoryDto,
  ArticleDto,
  BannerDto,
  ContactInfoDto,
  CreateArticleCategoryDto,
  CreateArticleDto,
  CreateBannerDto,
  CreateSliderDto,
  CustomerRequestStatus,
  CustomerRequestType,
  FaqInput,
  RequestUpdateInput,
  SliderDto,
  StorefrontHomeDto,
  StorePolicyDto,
  StoreSettingDto,
  SubscriberDto,
  UpsertStorePolicyDto,
  UpsertStoreSettingDto,
} from "@/types/ecommerce";

// ─── Articles & Article Categories ───────────────────────────────────────────

export function listArticles(
  query: { categoryId?: string; search?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<ArticleDto>>(API_ENDPOINTS.articles.base, {
    query: {
      categoryId: query.categoryId,
      search: query.search,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function getArticleById(id: string, signal?: AbortSignal) {
  return apiRequest<ArticleDto>(API_ENDPOINTS.articles.byId(id), { signal });
}

export function createArticle(dto: CreateArticleDto) {
  return apiRequest<ArticleDto>(API_ENDPOINTS.articles.base, {
    method: "POST",
    body: dto,
  });
}

export function updateArticle(id: string, dto: CreateArticleDto) {
  return apiRequest<ArticleDto>(API_ENDPOINTS.articles.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteArticle(id: string) {
  return apiRequest<void>(API_ENDPOINTS.articles.byId(id), {
    method: "DELETE",
  });
}

export function listArticleCategories(signal?: AbortSignal) {
  return apiRequest<ArticleCategoryDto[]>(API_ENDPOINTS.articles.categoriesPublic, {
    anonymous: true,
    signal,
  });
}

export function createArticleCategory(dto: CreateArticleCategoryDto) {
  return apiRequest<ArticleCategoryDto>(API_ENDPOINTS.articles.categories, {
    method: "POST",
    body: dto,
  });
}

export function updateArticleCategory(id: string, dto: CreateArticleCategoryDto) {
  return apiRequest<void>(API_ENDPOINTS.articles.categoryById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteArticleCategory(id: string) {
  return apiRequest<void>(API_ENDPOINTS.articles.categoryById(id), {
    method: "DELETE",
  });
}

// ─── Banners & Sliders ───────────────────────────────────────────────────────

export function listBanners(
  query: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<BannerDto>>(API_ENDPOINTS.banners.base, {
    query: { page: query.page ?? 1, pageSize: query.pageSize ?? 20 },
    signal,
  });
}

export function createBanner(dto: CreateBannerDto) {
  return apiRequest<BannerDto>(API_ENDPOINTS.banners.base, {
    method: "POST",
    body: dto,
  });
}

export function updateBanner(id: string, dto: CreateBannerDto) {
  return apiRequest<BannerDto>(API_ENDPOINTS.banners.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteBanner(id: string) {
  return apiRequest<void>(API_ENDPOINTS.banners.byId(id), {
    method: "DELETE",
  });
}

export function listSliders(
  query: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<SliderDto>>(API_ENDPOINTS.banners.sliders, {
    query: { page: query.page ?? 1, pageSize: query.pageSize ?? 20 },
    signal,
  });
}

export function createSlider(dto: CreateSliderDto) {
  return apiRequest<SliderDto>(API_ENDPOINTS.banners.sliders, {
    method: "POST",
    body: dto,
  });
}

export function updateSlider(id: string, dto: CreateSliderDto) {
  return apiRequest<SliderDto>(API_ENDPOINTS.banners.sliderById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteSlider(id: string) {
  return apiRequest<void>(API_ENDPOINTS.banners.sliderById(id), {
    method: "DELETE",
  });
}

// ─── Featured Categories & Brands ────────────────────────────────────────────

export function getStorefrontHome(signal?: AbortSignal) {
  return apiRequest<StorefrontHomeDto>(API_ENDPOINTS.featured.storefrontHome, {
    anonymous: true,
    signal,
  });
}

export function setCategoryFeatured(id: string, isFeatured: boolean) {
  return apiRequest<void>(API_ENDPOINTS.featured.category(id), {
    method: "PUT",
    body: { isFeatured },
  });
}

export function setBrandFeatured(id: string, isFeatured: boolean) {
  return apiRequest<void>(API_ENDPOINTS.featured.brand(id), {
    method: "PUT",
    body: { isFeatured },
  });
}

// ─── Newsletter, Customer Requests, FAQs ─────────────────────────────────────

export function listNewsletterSubscribers(
  query: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<SubscriberDto>>(API_ENDPOINTS.newsletter.base, {
    query: { page: query.page ?? 1, pageSize: query.pageSize ?? 50 },
    signal,
  });
}

export function deleteNewsletterSubscriber(id: string) {
  return apiRequest<void>(API_ENDPOINTS.newsletter.byId(id), {
    method: "DELETE",
  });
}

export function listCustomerRequests(
  query: {
    type?: CustomerRequestType;
    status?: CustomerRequestStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<AdminRequestDto>>(API_ENDPOINTS.requests.base, {
    query: {
      type: query.type,
      status: query.status,
      search: query.search,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function updateCustomerRequest(id: string, input: RequestUpdateInput) {
  return apiRequest<AdminRequestDto>(API_ENDPOINTS.requests.byId(id), {
    method: "PUT",
    body: input,
  });
}

export function listFaqs(signal?: AbortSignal) {
  return apiRequest<AdminFaqDto[]>(API_ENDPOINTS.faqs.base, { signal });
}

export function createFaq(input: FaqInput) {
  return apiRequest<AdminFaqDto>(API_ENDPOINTS.faqs.base, {
    method: "POST",
    body: input,
  });
}

export function updateFaq(id: string, input: FaqInput) {
  return apiRequest<AdminFaqDto>(API_ENDPOINTS.faqs.byId(id), {
    method: "PUT",
    body: input,
  });
}

export function deleteFaq(id: string) {
  return apiRequest<void>(API_ENDPOINTS.faqs.byId(id), {
    method: "DELETE",
  });
}

// ─── Store Settings, Contact & Policies ──────────────────────────────────────

export function listStoreSettings(group?: string, signal?: AbortSignal) {
  return apiRequest<StoreSettingDto[]>(API_ENDPOINTS.storeSettings.base, {
    query: { group },
    signal,
  });
}

export function upsertStoreSetting(dto: UpsertStoreSettingDto) {
  return apiRequest<StoreSettingDto>(API_ENDPOINTS.storeSettings.base, {
    method: "PUT",
    body: dto,
  });
}

export function getPublicContactInfo(signal?: AbortSignal) {
  return apiRequest<ContactInfoDto | null>(API_ENDPOINTS.storeSettings.publicContact, {
    anonymous: true,
    signal,
  });
}

export function upsertContactInfo(dto: ContactInfoDto) {
  return apiRequest<ContactInfoDto>(API_ENDPOINTS.storeSettings.contact, {
    method: "PUT",
    body: dto,
  });
}

export function listStorePolicies(signal?: AbortSignal) {
  return apiRequest<StorePolicyDto[]>(API_ENDPOINTS.storeSettings.policies, { signal });
}

export function upsertStorePolicy(dto: UpsertStorePolicyDto, id?: string) {
  return apiRequest<StorePolicyDto>(API_ENDPOINTS.storeSettings.policyById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteStorePolicy(id: string) {
  return apiRequest<void>(API_ENDPOINTS.storeSettings.policyById(id), {
    method: "DELETE",
  });
}
