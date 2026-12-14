import { productRepository } from "./product.repository";
import { productMapper } from "./product.mapper";

export const productService = {
  async findByBarcode(barcode: string) {
    return await productRepository.findByBarcode(barcode);
  },

  async findDetailsByBarcode(barcode: string) {
    const product = await productRepository.findDetailsByBarcode(barcode);

    if (!product) {
      return null;
    }

    return productMapper.toDetailsResponse(product);
  },

  async findDetailsById(productId: string) {
    const product = await productRepository.findDetailsById(productId);

    if (!product) {
      return null;
    }

    return productMapper.toDetailsResponse(product);
  },
};
