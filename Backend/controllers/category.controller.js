const Category = require("../models/category.model")
const Product = require("../models/product.model")
const categoryData = require("../category.json")
const {asyncHandler} = require("../utils/asyncHandler")
const {ApiError} = require("../utils/ApiError")
const {ApiResponse} = require("../utils/ApiResponse")

const fetchAllCategories = asyncHandler(async(req,res,next)=>{
    
        // active products grouped by category label, in a single pass
        const [categories, productCounts] = await Promise.all([
            Category.find().lean(),
            Product.aggregate([
                { $match: { deleted: { $ne: true } } },
                { $group: { _id: "$category", count: { $sum: 1 } } },
            ]),
        ])

        const countByLabel = new Map(
            productCounts.map(({ _id, count }) => [_id, count])
        )

        const categoriesWithProductCount = categories.map((category) => ({
            ...category,
            productCount: countByLabel.get(category.label) || 0,
        }))

        return res.status(200).json(new ApiResponse(200,"Successfully fetched Categories", categoriesWithProductCount))
      
})

const addCategory = asyncHandler((async(req,res,next)=>{
    const {label} = req.body

    const ifAlreadyExist = await Category.find({label})

    if(ifAlreadyExist.length){
        return next(new ApiError(409,"Category already exists"))
    }

    const newCategory = await Category.create({
        label
    })

    return res.status(200).json(new ApiResponse(200,"Category Added successfully",newCategory))

}))


const seedCategory = async(req,res)=>{
    try{
        await Category.create(categoryData)
    }catch(err){
        console.log({err})
        return res.status(500).json({success:false , message : "Something went wrong "})
    }
}

module.exports= {
    fetchAllCategories,
    seedCategory,
    addCategory
}