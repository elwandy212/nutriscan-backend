import { productRepository } from "./product.repository";

export const productService = {
  async findByBarcode(barcode: string) {
    const product = await productRepository.findByBarcode(barcode);

    return product;
  },
};
