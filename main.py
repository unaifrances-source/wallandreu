from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import models, database
from pydantic import BaseModel
from typing import List, Optional
import shutil
import os
import uuid

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

class ProductCreate(BaseModel):
    title: str
    description: str
    category: str
    price: float = 0.0
    transaction_type: str
    zone: str
    contact_phone: str
    image_url: Optional[str] = None
    is_location_verified: int = 0
    item_type: str = "product"

class ProductResponse(ProductCreate):
    id: int
    status: str
    is_flagged: int
    is_location_verified: int
    class Config:
        from_attributes = True

@app.post("/api/products", response_model=ProductResponse)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    # Simple moderation check
    banned_words = ["insulto", "timo", "ofensivo", "ilegal"]
    content_to_check = f"{product.title} {product.description}".lower()
    is_flagged = 1 if any(word in content_to_check for word in banned_words) else 0
    
    db_product = models.Product(**product.dict(), status="pending", is_flagged=is_flagged)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@app.get("/api/products", response_model=List[ProductResponse])
def read_products(skip: int = 0, limit: int = 100, item_type: Optional[str] = None, db: Session = Depends(get_db)):
    # Only show approved products to the public
    query = db.query(models.Product).filter(models.Product.status == "approved")
    if item_type:
        query = query.filter(models.Product.item_type == item_type)
    products = query.offset(skip).limit(limit).all()
    return products

@app.delete("/api/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(db_product)
    db.commit()
    return {"message": "Product deleted"}

# --- ADMIN ENDPOINTS ---
@app.get("/api/admin/pending", response_model=List[ProductResponse])
def get_pending_products(db: Session = Depends(get_db)):
    return db.query(models.Product).filter(models.Product.status == "pending").all()

@app.post("/api/admin/approve/{product_id}")
def approve_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db_product.status = "approved"
    db.commit()
    return {"status": "approved"}

@app.post("/api/admin/reject/{product_id}")
def reject_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db_product.status = "rejected"
    db.commit()
    return {"status": "rejected"}

# Upload image endpoint
@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    os.makedirs("static/uploads", exist_ok=True)
    file_extension = file.filename.split(".")[-1]
    file_name = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join("static/uploads", file_name)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return {"url": f"/static/uploads/{file_name}"}

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
def read_index():
    from fastapi.responses import FileResponse
    return FileResponse("static/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
