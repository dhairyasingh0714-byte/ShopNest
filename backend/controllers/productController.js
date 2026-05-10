const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');
const demoStore = require('../data/demoStore');

const getProducts = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      return res.json(demoStore.products);
    }

    const products = await Product.find({});
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      const product = demoStore.products.find((item) => item._id === req.params.id);
      if (product) return res.json(product);
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = await Product.findById(req.params.id);
    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;

    if (global.__USE_MEMORY_DB) {
      const product = {
        _id: `demo-product-${Date.now()}`,
        name,
        description,
        price: Number(price),
        category,
        stock: Number(stock),
        imageUrl: req.body.imageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
        ratings: 0,
        numReviews: 0
      };
      demoStore.products.push(product);
      return res.status(201).json(product);
    }

    let imageUrl = '';
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path);
      imageUrl = result.secure_url;
    }
    const product = new Product({
      name, description, price, category, stock, imageUrl
    });
    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;

    if (global.__USE_MEMORY_DB) {
      const product = demoStore.products.find((item) => item._id === req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found' });

      product.name = name || product.name;
      product.description = description || product.description;
      product.price = price ? Number(price) : product.price;
      product.category = category || product.category;
      product.stock = stock ? Number(stock) : product.stock;
      product.imageUrl = req.body.imageUrl || product.imageUrl;
      return res.json(product);
    }

    const product = await Product.findById(req.params.id);
    if (product) {
      product.name = name || product.name;
      product.description = description || product.description;
      product.price = price || product.price;
      product.category = category || product.category;
      product.stock = stock || product.stock;

      if (req.file) {
        const result = await cloudinary.uploader.upload(req.file.path);
        product.imageUrl = result.secure_url;
      }
      const updatedProduct = await product.save();
      res.json(updatedProduct);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    if (global.__USE_MEMORY_DB) {
      const index = demoStore.products.findIndex((item) => item._id === req.params.id);
      if (index === -1) return res.status(404).json({ message: 'Product not found' });
      demoStore.products.splice(index, 1);
      return res.json({ message: 'Product removed' });
    }

    const product = await Product.findById(req.params.id);
    if (product) {
      await product.deleteOne();
      res.json({ message: 'Product removed' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
