import { productService } from "../products/product.service";
import { scanRepository, type ScanProductFilter } from "./scan.repository";

export const scanService = {
  // Create a scan history.
  async createScan(data: { userId: string; barcode: string }) {
    // Find product using the barcode.
    const product = await scanRepository.findProductByBarcode(data.barcode);

    // Save scan history even if the product is not found.
    const scan = await scanRepository.create({
      userId: data.userId,
      productId: product?.id ?? null,
      scannedBarcode: data.barcode,
    });

    // Return product details if found.
    const productDetails = product
      ? await productService.findDetailsById(product.id)
      : null;

    return {
      id: scan.id,
      scannedBarcode: scan.scannedBarcode,
      scannedAt: scan.scannedAt,
      status: productDetails ? "found" : "not_found",
      product: productDetails,
    };
  },

  // Get scan histories with filter and pagination.
  async findScanHistories(data: {
    userId: string;
    filter: ScanProductFilter;
    page: number;
    limit: number;
  }) {
    const offset = (data.page - 1) * data.limit;

    const [scans, total] = await Promise.all([
      scanRepository.findByUserId({
        userId: data.userId,
        filter: data.filter,
        limit: data.limit,
        offset,
      }),

      scanRepository.countByUserId({
        userId: data.userId,
        filter: data.filter,
      }),
    ]);

    return {
      items: scans.map((scan) => ({
        id: scan.id,
        scannedBarcode: scan.scannedBarcode,
        scannedAt: scan.scannedAt,
        status: scan.productId ? "found" : "not_found",
        product: scan.product,
      })),

      pagination: {
        page: data.page,
        limit: data.limit,
        total,
        totalPages: Math.ceil(total / data.limit),
      },
    };
  },
};
