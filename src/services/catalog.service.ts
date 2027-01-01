import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/constants/endpoints";
import type { PagedResult } from "@/types/api";
import type {
  BrandDto,
  CategoryAttributeDto,
  CategoryDto,
  CategoryTreeDto,
  CreateBrandDto,
  CreateCategoryDto,
  CreateProductAttributeDto,
  CreateProductDto,
  CreateProductVariantDto,
  ModerateReviewDto,
  ProductAttributeDto,
  ProductDetailsDto,
  ProductFilterQuery,
  ProductListDto,
  ProductSpecificationDto,
  ProductSpecValueRequestDto,
  ProductVariantDto,
  ReviewDto,
  ReviewStatus,
  SetCategoryAttributeItemDto,
  UpdateProductDto,
  UploadedFileDto,
} from "@/types/ecommerce";

// ─── Products ────────────────────────────────────────────────────────────────

export function listProducts(query: ProductFilterQuery, signal?: AbortSignal) {
  return apiRequest<PagedResult<ProductListDto>>(API_ENDPOINTS.products.base, {
    query: {
      PageNumber: query.pageNumber ?? 1,
      PageSize: query.pageSize ?? 20,
      Search: query.search,
      CategoryId: query.categoryId,
      BrandId: query.brandId,
      InStockOnly: query.inStockOnly,
      IsFeatured: query.isFeatured,
      IsPublished: query.isPublished,
      Status: query.status,
      SortBy: query.sortBy,
      SortDirection: query.sortDirection,
    },
    signal,
  });
}

export function getProductById(id: string, signal?: AbortSignal) {
  return apiRequest<ProductDetailsDto>(API_ENDPOINTS.products.byId(id), { signal });
}

export function createProduct(dto: CreateProductDto) {
  return apiRequest<ProductDetailsDto>(API_ENDPOINTS.products.base, {
    method: "POST",
    body: dto,
  });
}

export function updateProduct(id: string, dto: UpdateProductDto) {
  return apiRequest<ProductDetailsDto>(API_ENDPOINTS.products.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteProduct(id: string) {
  return apiRequest<void>(API_ENDPOINTS.products.byId(id), {
    method: "DELETE",
  });
}

export function listProductVariants(productId: string, signal?: AbortSignal) {
  return apiRequest<ProductVariantDto[]>(API_ENDPOINTS.products.variants(productId), { signal });
}

export function createProductVariant(productId: string, dto: CreateProductVariantDto) {
  return apiRequest<ProductVariantDto>(API_ENDPOINTS.products.variants(productId), {
    method: "POST",
    body: dto,
  });
}

export function updateProductVariant(
  productId: string,
  variantId: string,
  dto: CreateProductVariantDto,
) {
  return apiRequest<ProductVariantDto>(
    API_ENDPOINTS.products.variantById(productId, variantId),
    {
      method: "PUT",
      body: dto,
    },
  );
}

export function deleteProductVariant(productId: string, variantId: string) {
  return apiRequest<void>(API_ENDPOINTS.products.variantById(productId, variantId), {
    method: "DELETE",
  });
}

export function getProductSpecifications(productId: string, signal?: AbortSignal) {
  return apiRequest<ProductSpecificationDto[]>(
    API_ENDPOINTS.products.publicSpecifications(productId),
    { signal },
  );
}

export function setProductSpecifications(
  productId: string,
  specifications: ProductSpecValueRequestDto[],
) {
  return apiRequest<void>(API_ENDPOINTS.products.specifications(productId), {
    method: "PUT",
    body: { specifications },
  });
}

// ─── Categories ──────────────────────────────────────────────────────────────

export function listCategories(signal?: AbortSignal) {
  return apiRequest<CategoryDto[]>(API_ENDPOINTS.categories.base, { signal });
}

export function listCategoriesTree(signal?: AbortSignal) {
  return apiRequest<CategoryTreeDto[]>(API_ENDPOINTS.categories.tree, { signal });
}

export function getCategoryById(id: string, signal?: AbortSignal) {
  return apiRequest<CategoryDto>(API_ENDPOINTS.categories.byId(id), { signal });
}

export function createCategory(dto: CreateCategoryDto) {
  return apiRequest<CategoryDto>(API_ENDPOINTS.categories.base, {
    method: "POST",
    body: dto,
  });
}

export function updateCategory(id: string, dto: CreateCategoryDto) {
  return apiRequest<CategoryDto>(API_ENDPOINTS.categories.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteCategory(id: string) {
  return apiRequest<void>(API_ENDPOINTS.categories.byId(id), {
    method: "DELETE",
  });
}

export function getCategoryAttributes(id: string, signal?: AbortSignal) {
  return apiRequest<CategoryAttributeDto[]>(API_ENDPOINTS.categories.publicAttributes(id), {
    signal,
  });
}

export function setCategoryAttributes(id: string, attributes: SetCategoryAttributeItemDto[]) {
  return apiRequest<void>(API_ENDPOINTS.categories.attributes(id), {
    method: "PUT",
    body: { attributes },
  });
}

// ─── Brands ──────────────────────────────────────────────────────────────────

export function listBrands(
  query: { search?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<BrandDto>>(API_ENDPOINTS.brands.base, {
    query: {
      search: query.search,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 50,
    },
    signal,
  });
}

export function getBrandById(id: string, signal?: AbortSignal) {
  return apiRequest<BrandDto>(API_ENDPOINTS.brands.byId(id), { signal });
}

export function createBrand(dto: CreateBrandDto) {
  return apiRequest<BrandDto>(API_ENDPOINTS.brands.base, {
    method: "POST",
    body: dto,
  });
}

export function updateBrand(id: string, dto: CreateBrandDto) {
  return apiRequest<BrandDto>(API_ENDPOINTS.brands.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteBrand(id: string) {
  return apiRequest<void>(API_ENDPOINTS.brands.byId(id), {
    method: "DELETE",
  });
}

// ─── Specifications & Attributes ─────────────────────────────────────────────

export function listAttributes(signal?: AbortSignal) {
  return apiRequest<ProductAttributeDto[]>(API_ENDPOINTS.specifications.attributes, { signal });
}

export function getAttributeById(id: string, signal?: AbortSignal) {
  return apiRequest<ProductAttributeDto>(API_ENDPOINTS.specifications.attributeById(id), {
    signal,
  });
}

export function createAttribute(dto: CreateProductAttributeDto) {
  return apiRequest<ProductAttributeDto>(API_ENDPOINTS.specifications.attributes, {
    method: "POST",
    body: dto,
  });
}

export function updateAttribute(id: string, dto: CreateProductAttributeDto) {
  return apiRequest<ProductAttributeDto>(API_ENDPOINTS.specifications.attributeById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteAttribute(id: string) {
  return apiRequest<void>(API_ENDPOINTS.specifications.attributeById(id), {
    method: "DELETE",
  });
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export function listReviews(
  query: { status?: ReviewStatus; productId?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<ReviewDto>>(API_ENDPOINTS.reviews.base, {
    query: {
      status: query.status,
      productId: query.productId,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function moderateReview(id: string, dto: ModerateReviewDto) {
  return apiRequest<ReviewDto>(API_ENDPOINTS.reviews.moderate(id), {
    method: "PUT",
    body: dto,
  });
}

// ─── Media ───────────────────────────────────────────────────────────────────

export function uploadMediaImage(file: File, category = "products") {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<UploadedFileDto>(API_ENDPOINTS.media.upload, {
    method: "POST",
    query: { category },
    body: formData,
  });
}

export function deleteMediaFile(storageKey: string) {
  return apiRequest<void>(API_ENDPOINTS.media.delete, {
    method: "DELETE",
    query: { storageKey },
  });
}
