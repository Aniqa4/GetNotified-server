const swaggerJsdoc = require("swagger-jsdoc");

const isProd = process.env.NODE_ENV === "production";

const servers = isProd
  ? [
      { url: "https://e-commerce-server-lemon-nu.vercel.app", description: "Production" },
      { url: "http://localhost:5000", description: "Local" },
    ]
  : [
      { url: "http://localhost:5000", description: "Local" },
      { url: "https://e-commerce-server-lemon-nu.vercel.app", description: "Production" },
    ];

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "E-Commerce API",
      version: "1.0.0",
      description:
        "REST API for e-commerce platform. Sign in via `/signin` to get an `accessToken`, then click **Authorize** and paste it.",
    },
    servers,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      parameters: {
        page: {
          name: "page",
          in: "query",
          description: "Page number (starts at 1)",
          schema: { type: "integer", default: 1, minimum: 1 },
        },
        limit: {
          name: "limit",
          in: "query",
          description: "Items per page",
          schema: { type: "integer", default: 20, minimum: 1 },
        },
      },
      schemas: {
        Pagination: {
          type: "object",
          properties: {
            total: { type: "integer", example: 100 },
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 20 },
            pages: { type: "integer", example: 5 },
          },
        },
        Size: {
          type: "object",
          required: ["label", "quantity"],
          properties: {
            label: { type: "string", example: "M" },
            quantity: { type: "integer", example: 10 },
          },
        },
        Variant: {
          type: "object",
          required: ["label"],
          properties: {
            label: { type: "string", example: "Red" },
            image: { type: "string", nullable: true, description: "Cloudinary URL for this variant" },
            hasSizes: { type: "boolean", default: false },
            sizes: { type: "array", items: { $ref: "#/components/schemas/Size" } },
            quantity: { type: "integer", description: "Used when hasSizes is false", example: 20 },
          },
        },
        Product: {
          type: "object",
          properties: {
            _id: { type: "string" },
            productName: { type: "string" },
            productImage: { type: "array", items: { type: "string" } },
            price: { type: "number" },
            discountedPrice: { type: "number", nullable: true },
            finalPrice: { type: "number" },
            categoryName: { type: "string" },
            categoryID: { type: "string" },
            subCategoryName: { type: "string", nullable: true },
            subCategoryID: { type: "string", nullable: true },
            subSubCategoryName: { type: "string", nullable: true },
            subSubCategoryID: { type: "string", nullable: true },
            availableQuantity: { type: "integer" },
            soldQuantity: { type: "integer", nullable: true },
            description: { type: "string" },
            featured: { type: "boolean" },
            hasVariants: { type: "boolean" },
            variants: { type: "array", items: { $ref: "#/components/schemas/Variant" } },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        ProductInput: {
          type: "object",
          required: ["productName", "price", "categoryName", "categoryID", "description"],
          properties: {
            productName: { type: "string" },
            productImage: { type: "array", items: { type: "string" } },
            price: { type: "number" },
            discountedPrice: { type: "number" },
            categoryName: { type: "string" },
            categoryID: { type: "string" },
            subCategoryName: { type: "string" },
            subCategoryID: { type: "string" },
            subSubCategoryName: { type: "string" },
            subSubCategoryID: { type: "string" },
            availableQuantity: { type: "integer", description: "Required when hasVariants is false" },
            description: { type: "string" },
            featured: { type: "boolean" },
            hasVariants: { type: "boolean" },
            variants: { type: "array", items: { $ref: "#/components/schemas/Variant" } },
          },
        },
        SubSubCategory: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
          },
        },
        SubCategory: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            subSubCategories: {
              type: "array",
              items: { $ref: "#/components/schemas/SubSubCategory" },
            },
          },
        },
        Category: {
          type: "object",
          properties: {
            _id: { type: "string" },
            categoryName: { type: "string" },
            description: { type: "string" },
            subCategories: {
              type: "array",
              items: { $ref: "#/components/schemas/SubCategory" },
            },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        CartItem: {
          type: "object",
          properties: {
            _id: { type: "string" },
            productId: { type: "string" },
            productName: { type: "string" },
            productImage: { type: "string", nullable: true },
            price: { type: "number", description: "Original price" },
            discountedPrice: { type: "number", nullable: true, description: "Discounted price if applicable" },
            variantLabel: { type: "string", nullable: true, example: "Red" },
            sizeLabel: { type: "string", nullable: true, example: "M" },
            quantity: { type: "integer" },
            finalPrice: { type: "number", description: "Effective price × quantity" },
          },
        },
        OrderItem: {
          type: "object",
          properties: {
            productId: { type: "string" },
            productName: { type: "string" },
            productImage: { type: "string", nullable: true, description: "Variant image if applicable, otherwise first product image" },
            variantLabel: { type: "string", nullable: true, example: "Red" },
            sizeLabel: { type: "string", nullable: true, example: "M" },
            price: { type: "number" },
            quantity: { type: "integer" },
            finalPrice: { type: "number" },
          },
        },
        Customer: {
          type: "object",
          required: ["name", "email"],
          properties: {
            name: { type: "string" },
            email: { type: "string", format: "email" },
            address: { type: "string" },
            phone: { type: "string" },
          },
        },
        Order: {
          type: "object",
          properties: {
            _id: { type: "string" },
            userId: { type: "string" },
            items: { type: "array", items: { $ref: "#/components/schemas/OrderItem" } },
            customer: { $ref: "#/components/schemas/Customer" },
            subtotal: { type: "number" },
            deliveryCharge: { type: "number" },
            totalAmount: { type: "number" },
            paymentStatus: { type: "string", enum: ["pending", "paid", "failed", "refunded"] },
            orderStatus: { type: "string", enum: ["pending", "processing", "shipped", "delivered", "cancelled"] },
            paymentMethod: { type: "string" },
            notes: { type: "string" },
            isGuest: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        User: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["user", "admin"] },
            phone: { type: "string" },
            address: { type: "string" },
            profilePicture: { type: "string" },
            authProvider: { type: "string", enum: ["local", "google"] },
            isEmailVerified: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        AuthTokens: {
          type: "object",
          properties: {
            message: { type: "string" },
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
            user: { $ref: "#/components/schemas/User" },
          },
        },
        Notification: {
          type: "object",
          properties: {
            _id: { type: "string" },
            userId: { type: "string" },
            message: { type: "string" },
            actionType: {
              type: "string",
              enum: ["product:added", "order:created", "order:statusChanged", "payment:statusChanged", "other"],
            },
            isRead: { type: "boolean" },
            relatedData: {
              type: "object",
              properties: {
                productId: { type: "string" },
                orderId: { type: "string" },
                oldStatus: { type: "string" },
                newStatus: { type: "string" },
              },
            },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Error: {
          type: "object",
          properties: { message: { type: "string" } },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
};

module.exports = swaggerJsdoc(options);
