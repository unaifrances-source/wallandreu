from sqlalchemy import Column, Integer, String, Float, DateTime
from database import Base
import datetime

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String)
    category = Column(String, index=True) # Muebles, Ropa, Electrónica, etc.
    price = Column(Float, default=0.0)
    transaction_type = Column(String) # Regalo, Venta, Trueque
    zone = Column(String) # Plaza Orfila, Carrer Gran, La Sagrera, etc.
    image_url = Column(String, nullable=True)
    contact_phone = Column(String)
    status = Column(String, default="pending") # pending, approved, rejected
    is_flagged = Column(Integer, default=0) # 0: clean, 1: contains flagged content
    is_location_verified = Column(Integer, default=0) # 0: no, 1: yes
    item_type = Column(String, default="product") # product, service
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
