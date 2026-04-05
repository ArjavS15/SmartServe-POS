from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import secrets
from bson import ObjectId
import asyncio
import json
import qrcode
import io
import base64
import re
import random

# AI imports (optional in local environments)
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ImportError:
    LlmChat = None
    UserMessage = None

ROOT_DIR = Path(__file__).parent

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get("JWT_SECRET", secrets.token_hex(32))
JWT_ALGORITHM = "HS256"

# Stripe Configuration
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:3000")

# Create the main app
app = FastAPI(title="SmartServe POS API")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
products_router = APIRouter(prefix="/products", tags=["Products"])
tables_router = APIRouter(prefix="/tables", tags=["Tables"])
orders_router = APIRouter(prefix="/orders", tags=["Orders"])
online_orders_router = APIRouter(prefix="/online-orders", tags=["Online Orders"])
kitchen_router = APIRouter(prefix="/kitchen", tags=["Kitchen"])
payments_router = APIRouter(prefix="/payments", tags=["Payments"])
reports_router = APIRouter(prefix="/reports", tags=["Reports"])
ai_router = APIRouter(prefix="/ai", tags=["AI"])

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

ALLOWED_ROLES = {"admin", "waiter", "chef", "customer"}

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {"kitchen": [], "customer": []}
    
    async def connect(self, websocket: WebSocket, channel: str):
        await websocket.accept()
        if channel not in self.active_connections:
            self.active_connections[channel] = []
        self.active_connections[channel].append(websocket)
    
    def disconnect(self, websocket: WebSocket, channel: str):
        if channel in self.active_connections:
            self.active_connections[channel].remove(websocket)
    
    async def broadcast(self, message: dict, channel: str):
        if channel in self.active_connections:
            for connection in self.active_connections[channel]:
                try:
                    await connection.send_json(message)
                except:
                    pass

manager = ConnectionManager()

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def normalize_role(role: Optional[str]) -> str:
    if not role:
        return "waiter"
    role_normalized = role.strip().lower().replace(" ", "_")
    aliases = {
        "kitchen_staff": "chef",
        "kitchen": "chef",
        "staff": "waiter"
    }
    return aliases.get(role_normalized, role_normalized)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        user["role"] = normalize_role(user.get("role"))
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def serialize_doc(doc: dict) -> dict:
    """Convert MongoDB document to JSON-serializable format"""
    if doc is None:
        return None
    result = {}
    for key, value in doc.items():
        if key == "_id":
            result["id"] = str(value)
        elif isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
        else:
            result[key] = value
    return result

def require_roles(*allowed_roles: str):
    allowed = {normalize_role(role) for role in allowed_roles}

    async def role_dependency(user: dict = Depends(get_current_user)):
        user_role = normalize_role(user.get("role"))
        if user_role not in allowed:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user

    return role_dependency

# ==================== PYDANTIC MODELS ====================

# Auth Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Optional[str] = "waiter"

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str

class UserRoleUpdate(BaseModel):
    role: str

# Product Models
class ProductVariant(BaseModel):
    attribute: str
    value: str
    extra_price: float = 0.0

class ProductCreate(BaseModel):
    name: str
    category: str
    price: float
    description: Optional[str] = ""
    image_url: Optional[str] = ""
    variants: Optional[List[ProductVariant]] = []
    is_available: bool = True

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    variants: Optional[List[ProductVariant]] = None
    is_available: Optional[bool] = None

class CategoryCreate(BaseModel):
    name: str
    icon_url: Optional[str] = ""

# Table Models
class TableCreate(BaseModel):
    table_number: int
    seats: int = 4

class TableUpdate(BaseModel):
    table_number: Optional[int] = None
    seats: Optional[int] = None
    status: Optional[str] = None  # free, occupied, reserved

# Order Models
class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    variants: Optional[List[dict]] = []
    notes: Optional[str] = ""

class OrderCreate(BaseModel):
    table_id: str
    items: List[OrderItem]

class OrderItemAdd(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    variants: Optional[List[dict]] = []
    notes: Optional[str] = ""

class OrderStatusUpdate(BaseModel):
    status: str  # created, sent, preparing, completed, paid, cancelled

class OnlineOrderCreate(BaseModel):
    customer_name: Optional[str] = ""
    phone_number: Optional[str] = ""
    order_type: str  # takeaway, delivery
    items: List[OrderItem]
    notes: Optional[str] = ""

# Payment Models
class PaymentCreate(BaseModel):
    order_id: str
    method: str  # cash, card, upi
    amount: float

# ==================== AUTH ROUTES ====================

@auth_router.post("/register")
async def register(user: UserRegister):
    email = user.email.lower()
    role = normalize_role(user.role)
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed roles: {sorted(ALLOWED_ROLES)}")
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(user.password)
    user_doc = {
        "name": user.name,
        "email": email,
        "password_hash": hashed,
        "role": role,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response = JSONResponse(content={
        "id": user_id,
        "name": user.name,
        "email": email,
        "role": role
    })
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return response

@auth_router.post("/login")
async def login(user: UserLogin):
    email = user.email.lower()
    requested_role = normalize_role(user.role) if user.role else None
    db_user = await db.users.find_one({"email": email})
    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(user.password, db_user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    actual_role = normalize_role(db_user.get("role"))
    if requested_role and requested_role != actual_role:
        raise HTTPException(status_code=401, detail="Role does not match this account")
    
    user_id = str(db_user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response = JSONResponse(content={
        "id": user_id,
        "name": db_user["name"],
        "email": email,
        "role": actual_role
    })
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return response

@auth_router.post("/logout")
async def logout():
    response = JSONResponse(content={"message": "Logged out"})
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return response

@auth_router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@auth_router.get("/users")
async def list_users(admin: dict = Depends(require_roles("admin"))):
    users = await db.users.find({}, {"password_hash": 0}).to_list(1000)
    response = []
    for user in users:
        user["_id"] = str(user["_id"])
        user["id"] = user["_id"]
        user["role"] = normalize_role(user.get("role"))
        response.append({
            "id": user["id"],
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "role": user.get("role", "waiter")
        })
    return response

@auth_router.put("/users/{user_id}/role")
async def update_user_role(user_id: str, payload: UserRoleUpdate, admin: dict = Depends(require_roles("admin"))):
    role = normalize_role(payload.role)
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed roles: {sorted(ALLOWED_ROLES)}")

    try:
        object_id = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user id")

    result = await db.users.update_one({"_id": object_id}, {"$set": {"role": role}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")

    return {"message": "Role updated", "user_id": user_id, "role": role}

# ==================== PRODUCTS ROUTES ====================

@products_router.get("")
async def get_products(category: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    products = await db.products.find(query, {"_id": 0}).to_list(1000)
    return products

@products_router.get("/categories")
async def get_categories():
    product_categories = await db.products.distinct("category")
    category_docs = await db.categories.find({}, {"_id": 0, "name": 1}).to_list(1000)

    merged = {}
    for category in [doc.get("name", "") for doc in category_docs] + product_categories:
        normalized = category.strip()
        if normalized:
            merged[normalized.lower()] = normalized

    return sorted(merged.values(), key=lambda x: x.lower())

@products_router.post("/categories")
async def create_category(category: CategoryCreate, user: dict = Depends(require_roles("admin"))):
    name = category.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name is required")

    name_lower = name.lower()

    existing_category = await db.categories.find_one({"name_lower": name_lower})
    existing_product_category = await db.products.find_one(
        {"category": {"$regex": f"^{re.escape(name)}$", "$options": "i"}},
        {"_id": 1}
    )

    if existing_category or existing_product_category:
        raise HTTPException(status_code=400, detail="Category already exists")

    category_doc = {
        "id": str(uuid.uuid4()),
        "name": name,
        "name_lower": name_lower,
        "icon_url": category.icon_url or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.categories.insert_one(category_doc)

    return {k: v for k, v in category_doc.items() if k not in ["_id", "name_lower"]}

@products_router.get("/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@products_router.post("")
async def create_product(product: ProductCreate, user: dict = Depends(require_roles("admin"))):
    product_doc = product.model_dump()
    product_doc["id"] = str(uuid.uuid4())
    product_doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.products.insert_one(product_doc)
    return {k: v for k, v in product_doc.items() if k != "_id"}

@products_router.put("/{product_id}")
async def update_product(product_id: str, product: ProductUpdate, user: dict = Depends(require_roles("admin"))):
    update_data = {k: v for k, v in product.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated = await db.products.find_one({"id": product_id}, {"_id": 0})
    return updated

@products_router.delete("/{product_id}")
async def delete_product(product_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# ==================== TABLES ROUTES ====================

@tables_router.get("")
async def get_tables(user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    tables = await db.tables.find({}, {"_id": 0}).to_list(100)
    return tables

@tables_router.get("/{table_id}")
async def get_table(table_id: str, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    table = await db.tables.find_one({"id": table_id}, {"_id": 0})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")
    return table

@tables_router.post("")
async def create_table(table: TableCreate, user: dict = Depends(require_roles("admin"))):
    existing = await db.tables.find_one({"table_number": table.table_number})
    if existing:
        raise HTTPException(status_code=400, detail="Table number already exists")
    
    table_doc = table.model_dump()
    table_doc["id"] = str(uuid.uuid4())
    table_doc["status"] = "free"
    table_doc["current_order_id"] = None
    table_doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.tables.insert_one(table_doc)
    return {k: v for k, v in table_doc.items() if k != "_id"}

@tables_router.put("/{table_id}")
async def update_table(table_id: str, table: TableUpdate, user: dict = Depends(require_roles("admin"))):
    update_data = {k: v for k, v in table.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.tables.update_one({"id": table_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Table not found")
    
    updated = await db.tables.find_one({"id": table_id}, {"_id": 0})
    return updated

@tables_router.delete("/{table_id}")
async def delete_table(table_id: str, user: dict = Depends(require_roles("admin"))):
    result = await db.tables.delete_one({"id": table_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Table not found")
    return {"message": "Table deleted"}

# ==================== ORDERS ROUTES ====================

@orders_router.get("")
async def get_orders(
    status: Optional[str] = None,
    table_id: Optional[str] = None,
    user: dict = Depends(require_roles("admin", "waiter", "chef"))
):
    query = {"is_online": {"$ne": True}}
    if status:
        query["status"] = status
    if table_id:
        query["table_id"] = table_id
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@orders_router.get("/{order_id}")
async def get_order(order_id: str):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@orders_router.get("/queue/display")
async def get_display_queue():
    """
    Public queue endpoint for customer display screens.
    Returns active kitchen orders in FIFO order with normalized status labels:
    pending, preparing, ready.
    """
    active_statuses = ["sent", "pending", "preparing", "ready", "completed"]
    orders = await db.orders.find(
        {"status": {"$in": active_statuses}},
        {"_id": 0, "id": 1, "status": 1, "created_at": 1, "is_online": 1, "order_type": 1, "items": 1}
    ).sort("created_at", 1).to_list(500)

    product_ids = set()
    for order in orders:
        for item in order.get("items", []):
            if item.get("product_id"):
                product_ids.add(item["product_id"])

    product_image_map: Dict[str, str] = {}
    if product_ids:
        products = await db.products.find(
            {"id": {"$in": list(product_ids)}},
            {"_id": 0, "id": 1, "image_url": 1}
        ).to_list(1000)
        product_image_map = {product.get("id"): product.get("image_url", "") for product in products}

    def normalize_display_status(status: str) -> str:
        if status in ["sent", "pending"]:
            return "pending"
        if status == "preparing":
            return "preparing"
        if status in ["ready", "completed"]:
            return "ready"
        return "pending"

    queue = []
    for order in orders:
        preview_items = []
        for item in order.get("items", [])[:3]:
            preview_items.append({
                "product_id": item.get("product_id"),
                "product_name": item.get("product_name", ""),
                "quantity": item.get("quantity", 1),
                "image_url": product_image_map.get(item.get("product_id"), "")
            })

        queue.append({
            "id": order.get("id"),
            "status": normalize_display_status(order.get("status", "pending")),
            "raw_status": order.get("status", "pending"),
            "created_at": order.get("created_at"),
            "is_online": order.get("is_online", False),
            "order_type": order.get("order_type", ""),
            "preview_items": preview_items
        })

    return {"orders": queue}

@orders_router.post("")
async def create_order(order: OrderCreate, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    # Calculate total
    total = sum(item.quantity * item.unit_price for item in order.items)
    
    order_doc = {
        "id": str(uuid.uuid4()),
        "table_id": order.table_id,
        "items": [item.model_dump() for item in order.items],
        "total": total,
        "status": "created",
        "created_by": user.get("id"),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    
    # Update table status
    await db.tables.update_one(
        {"id": order.table_id},
        {"$set": {"status": "occupied", "current_order_id": order_doc["id"]}}
    )
    
    return {k: v for k, v in order_doc.items() if k != "_id"}

@orders_router.post("/{order_id}/items")
async def add_order_item(order_id: str, item: OrderItemAdd, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    item_dict = item.model_dump()
    new_total = order["total"] + (item.quantity * item.unit_price)
    
    await db.orders.update_one(
        {"id": order_id},
        {
            "$push": {"items": item_dict},
            "$set": {"total": new_total, "updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

@orders_router.put("/{order_id}/status")
async def update_order_status(order_id: str, status_update: OrderStatusUpdate, user: dict = Depends(require_roles("admin", "waiter"))):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    valid_statuses = ["created", "sent", "pending", "preparing", "ready", "completed", "paid", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status_update.status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # If sent, broadcast to kitchen
    if status_update.status == "sent":
        order["status"] = "sent"
        await manager.broadcast({"type": "new_order", "order": {k: v for k, v in order.items() if k != "_id"}}, "kitchen")
    
    # If paid/completed, free up table
    if status_update.status in ["paid", "cancelled"] and order.get("table_id"):
        await db.tables.update_one(
            {"id": order["table_id"]},
            {"$set": {"status": "free", "current_order_id": None}}
        )
    
    # Broadcast status update
    await manager.broadcast({"type": "order_update", "order_id": order_id, "status": status_update.status}, "kitchen")
    await manager.broadcast({"type": "order_update", "order_id": order_id, "status": status_update.status}, "customer")
    
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

@orders_router.delete("/{order_id}")
async def delete_order(order_id: str, user: dict = Depends(require_roles("admin", "waiter"))):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Free up table
    if order.get("table_id"):
        await db.tables.update_one(
            {"id": order["table_id"]},
            {"$set": {"status": "free", "current_order_id": None}}
        )
    
    await db.orders.delete_one({"id": order_id})
    return {"message": "Order deleted"}

# ==================== ONLINE ORDERS ROUTES ====================

@online_orders_router.post("")
async def create_online_order(payload: OnlineOrderCreate, user: dict = Depends(require_roles("admin"))):
    order_type = payload.order_type.strip().lower()
    if order_type not in ["takeaway", "delivery"]:
        raise HTTPException(status_code=400, detail="order_type must be takeaway or delivery")
    if not payload.items:
        raise HTTPException(status_code=400, detail="At least one item is required")

    total = sum(item.quantity * item.unit_price for item in payload.items)
    order_doc = {
        "id": str(uuid.uuid4()),
        "table_id": None,
        "is_online": True,
        "channel": "online",
        "customer_name": payload.customer_name or "",
        "phone_number": payload.phone_number or "",
        "order_type": order_type,
        "notes": payload.notes or "",
        "items": [item.model_dump() for item in payload.items],
        "total": round(total, 2),
        "status": "pending",
        "created_by": user.get("id"),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    safe_order = {k: v for k, v in order_doc.items() if k != "_id"}
    await manager.broadcast({"type": "new_order", "order": safe_order}, "kitchen")
    return safe_order

@online_orders_router.get("")
async def get_online_orders(
    status: Optional[str] = None,
    order_type: Optional[str] = None,
    user: dict = Depends(require_roles("admin"))
):
    query = {"is_online": True}
    if status:
        query["status"] = status
    if order_type:
        query["order_type"] = order_type.strip().lower()
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders

# ==================== KITCHEN ROUTES ====================

@kitchen_router.get("/orders")
async def get_kitchen_orders(user: dict = Depends(require_roles("admin", "chef"))):
    # Table: sent/preparing/completed; Online: pending/preparing/ready/completed
    orders = await db.orders.find(
        {"status": {"$in": ["sent", "pending", "preparing", "ready", "completed"]}},
        {"_id": 0}
    ).sort("created_at", 1).to_list(50)
    return orders

@kitchen_router.put("/orders/{order_id}/status")
async def update_kitchen_order_status(
    order_id: str,
    status_update: OrderStatusUpdate,
    user: dict = Depends(require_roles("admin", "chef"))
):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_online = order.get("is_online") is True
    valid_statuses = ["preparing", "ready", "completed"] if is_online else ["preparing", "completed"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Kitchen can only set: {valid_statuses}")
    
    result = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status_update.status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Broadcast update
    await manager.broadcast({"type": "order_update", "order_id": order_id, "status": status_update.status}, "kitchen")
    if is_online:
        await manager.broadcast({"type": "online_order_update", "order_id": order_id, "status": status_update.status}, "kitchen")
    else:
        await manager.broadcast({"type": "order_update", "order_id": order_id, "status": status_update.status}, "customer")
    
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

# ==================== PAYMENTS ROUTES ====================

@payments_router.post("/process")
async def process_payment(payment: PaymentCreate, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    order = await db.orders.find_one({"id": payment.order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order["status"] == "paid":
        raise HTTPException(status_code=400, detail="Order already paid")
    
    payment_doc = {
        "id": str(uuid.uuid4()),
        "order_id": payment.order_id,
        "method": payment.method,
        "amount": payment.amount,
        "status": "completed",
        "processed_by": user.get("id"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment_doc)
    
    # Also create payment_transactions record
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "order_id": payment.order_id,
        "session_id": None,
        "method": payment.method,
        "amount": payment.amount,
        "currency": "usd",
        "status": "completed",
        "payment_status": "paid",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    # Update order status
    await db.orders.update_one(
        {"id": payment.order_id},
        {"$set": {"status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Free up table
    await db.tables.update_one(
        {"id": order["table_id"]},
        {"$set": {"status": "free", "current_order_id": None}}
    )
    
    # Broadcast payment complete
    await manager.broadcast({"type": "payment_complete", "order_id": payment.order_id}, "customer")
    
    return {k: v for k, v in payment_doc.items() if k != "_id"}

@payments_router.post("/stripe/create-session")
async def create_stripe_session(request: Request, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    
    body = await request.json()
    order_id = body.get("order_id")
    origin_url = body.get("origin_url")
    
    if not order_id or not origin_url:
        raise HTTPException(status_code=400, detail="order_id and origin_url required")
    
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    amount = float(order["total"])
    
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/payments/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}&order_id={order_id}"
    cancel_url = f"{origin_url}/payment/cancel?order_id={order_id}"
    
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"order_id": order_id, "user_id": user.get("id", "")}
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create pending transaction
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "order_id": order_id,
        "session_id": session.session_id,
        "method": "card",
        "amount": amount,
        "currency": "usd",
        "status": "initiated",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@payments_router.get("/stripe/status/{session_id}")
async def get_stripe_status(session_id: str, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    host_url = "https://example.com"  # Not used for status check
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{host_url}/webhook")
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction if paid
    if status.payment_status == "paid":
        transaction = await db.payment_transactions.find_one({"session_id": session_id})
        if transaction and transaction.get("payment_status") != "paid":
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"status": "completed", "payment_status": "paid"}}
            )
            
            # Update order
            if transaction.get("order_id"):
                order = await db.orders.find_one({"id": transaction["order_id"]})
                if order:
                    await db.orders.update_one(
                        {"id": transaction["order_id"]},
                        {"$set": {"status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
                    )
                    await db.tables.update_one(
                        {"id": order["table_id"]},
                        {"$set": {"status": "free", "current_order_id": None}}
                    )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@payments_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    host_url = str(request.base_url).rstrip("/")
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{host_url}/api/payments/webhook/stripe")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"status": "completed", "payment_status": "paid"}}
            )
            
            order_id = webhook_response.metadata.get("order_id")
            if order_id:
                order = await db.orders.find_one({"id": order_id})
                if order:
                    await db.orders.update_one(
                        {"id": order_id},
                        {"$set": {"status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
                    )
                    await db.tables.update_one(
                        {"id": order["table_id"]},
                        {"$set": {"status": "free", "current_order_id": None}}
                    )
        
        return {"received": True}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"received": True}

@payments_router.get("/generate-qr/{order_id}")
async def generate_upi_qr(order_id: str, user: dict = Depends(require_roles("admin", "waiter", "customer"))):
    """Generate a UPI QR code for payment"""
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    amount = order["total"]
    upi_id = "smartserve@upi"  # Demo UPI ID
    
    # Generate UPI payment URL
    upi_url = f"upi://pay?pa={upi_id}&pn=SmartServe&am={amount}&cu=INR&tn=Order{order_id[:8]}"
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(upi_url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    img_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "qr_code": f"data:image/png;base64,{img_base64}",
        "amount": amount,
        "upi_id": upi_id,
        "order_id": order_id
    }

# ==================== REPORTS ROUTES ====================

@reports_router.get("/summary")
async def get_reports_summary(period: Optional[str] = "today", user: dict = Depends(require_roles("admin"))):
    now = datetime.now(timezone.utc)
    
    if period == "today":
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now - timedelta(days=30)
    else:
        start_date = now - timedelta(days=30)
    
    start_str = start_date.isoformat()
    
    # Get paid orders
    orders = await db.orders.find(
        {"status": "paid", "created_at": {"$gte": start_str}}
    ).to_list(1000)
    
    total_sales = sum(order.get("total", 0) for order in orders)
    total_orders = len(orders)
    avg_order_value = total_sales / total_orders if total_orders > 0 else 0
    
    # Get today's orders count
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_orders = await db.orders.count_documents({"created_at": {"$gte": today_start}})
    
    return {
        "total_sales": round(total_sales, 2),
        "total_orders": total_orders,
        "avg_order_value": round(avg_order_value, 2),
        "today_orders": today_orders,
        "period": period
    }

@reports_router.get("/sales-trend")
async def get_sales_trend(days: int = 7, user: dict = Depends(require_roles("admin"))):
    now = datetime.now(timezone.utc)
    trend = []
    
    for i in range(days - 1, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        orders = await db.orders.find({
            "status": "paid",
            "created_at": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        }).to_list(1000)
        
        total = sum(order.get("total", 0) for order in orders)
        trend.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "day": day_start.strftime("%a"),
            "sales": round(total, 2),
            "orders": len(orders)
        })
    
    return trend

@reports_router.get("/top-products")
async def get_top_products(limit: int = 10, user: dict = Depends(require_roles("admin"))):
    # Aggregate product sales from orders
    orders = await db.orders.find({"status": "paid"}).to_list(1000)
    
    product_sales = {}
    for order in orders:
        for item in order.get("items", []):
            product_id = item.get("product_id")
            product_name = item.get("product_name", "Unknown")
            qty = item.get("quantity", 0)
            revenue = qty * item.get("unit_price", 0)
            
            if product_id not in product_sales:
                product_sales[product_id] = {"name": product_name, "quantity": 0, "revenue": 0}
            product_sales[product_id]["quantity"] += qty
            product_sales[product_id]["revenue"] += revenue
    
    # Sort by quantity
    sorted_products = sorted(product_sales.values(), key=lambda x: x["quantity"], reverse=True)
    return sorted_products[:limit]

@reports_router.get("/peak-hours")
async def get_peak_hours(user: dict = Depends(require_roles("admin"))):
    orders = await db.orders.find({"status": "paid"}).to_list(1000)
    
    hourly_data = {i: {"orders": 0, "revenue": 0} for i in range(24)}
    
    for order in orders:
        created_at = order.get("created_at", "")
        if created_at:
            try:
                dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                hour = dt.hour
                hourly_data[hour]["orders"] += 1
                hourly_data[hour]["revenue"] += order.get("total", 0)
            except:
                pass
    
    return [{"hour": h, **data} for h, data in hourly_data.items()]

# ==================== AI ROUTES ====================

@ai_router.get("/recommendations/{order_id}")
async def get_ai_recommendations(order_id: str, user: dict = Depends(require_roles("admin", "waiter"))):
    """Get AI-powered recommendations based on current order"""
    order = await db.orders.find_one({"id": order_id})
    
    current_items = []
    if order:
        current_items = [item.get("product_name", "") for item in order.get("items", [])]
    
    # Get all products for context
    products = await db.products.find({}, {"_id": 0, "name": 1, "category": 1, "price": 1}).to_list(100)
    
    # Get popular items from past orders
    top_products = await get_top_products(5)
    popular_names = [p["name"] for p in top_products]
    
    if EMERGENT_LLM_KEY and LlmChat and UserMessage:
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"recommend-{order_id}",
                system_message="You are a restaurant recommendation AI. Suggest 3-4 menu items that pair well with the customer's current order. Be concise and helpful. Return JSON array with 'name' and 'reason' fields."
            ).with_model("openai", "gpt-5.2")
            
            prompt = f"""Current order items: {', '.join(current_items) if current_items else 'Empty cart'}
Available menu items: {json.dumps([p['name'] for p in products])}
Popular items: {', '.join(popular_names)}

Suggest complementary items to add to the order. Return a JSON array."""
            
            response = await chat.send_message(UserMessage(text=prompt))
            
            # Try to parse JSON from response
            try:
                # Find JSON in response
                import re
                json_match = re.search(r'\[.*\]', response, re.DOTALL)
                if json_match:
                    recommendations = json.loads(json_match.group())
                else:
                    recommendations = [{"name": p, "reason": "Popular choice"} for p in popular_names[:3]]
            except:
                recommendations = [{"name": p, "reason": "Popular choice"} for p in popular_names[:3]]
            
            return {"recommendations": recommendations, "source": "ai"}
        except Exception as e:
            logger.error(f"AI recommendation error: {e}")
    
    # Fallback to rule-based recommendations
    recommendations = [{"name": p, "reason": "Customer favorite"} for p in popular_names[:3]]
    return {"recommendations": recommendations, "source": "rule-based"}

@ai_router.get("/insights")
async def get_ai_insights(user: dict = Depends(require_roles("admin"))):
    """Get AI-powered business insights"""
    # Gather data
    summary = await get_reports_summary("month")
    top_products = await get_top_products(5)
    trend = await get_sales_trend(7)
    
    insights = []
    
    # Sales insight
    if summary["total_sales"] > 0:
        insights.append({
            "type": "sales",
            "title": "Monthly Revenue",
            "value": f"${summary['total_sales']:,.2f}",
            "description": f"From {summary['total_orders']} orders this month"
        })
    
    # Top product insight
    if top_products:
        top = top_products[0]
        insights.append({
            "type": "product",
            "title": "Best Seller",
            "value": top["name"],
            "description": f"Sold {top['quantity']} units, ${top['revenue']:,.2f} revenue"
        })
    
    # Trend insight
    if len(trend) >= 2:
        recent_avg = sum(d["sales"] for d in trend[-3:]) / 3
        older_avg = sum(d["sales"] for d in trend[:-3]) / max(len(trend) - 3, 1)
        if older_avg > 0:
            change = ((recent_avg - older_avg) / older_avg) * 100
            trend_direction = "up" if change > 0 else "down"
            insights.append({
                "type": "trend",
                "title": "Sales Trend",
                "value": f"{abs(change):.1f}%",
                "description": f"Sales trending {trend_direction} compared to earlier this week"
            })
    
    # AI-generated insight
    if EMERGENT_LLM_KEY and summary["total_orders"] > 0 and LlmChat and UserMessage:
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id="insights-daily",
                system_message="You are a restaurant business analyst. Provide one actionable insight in 1-2 sentences based on the data."
            ).with_model("openai", "gpt-5.2")
            
            prompt = f"""Restaurant data:
- Total sales this month: ${summary['total_sales']:,.2f}
- Total orders: {summary['total_orders']}
- Average order: ${summary['avg_order_value']:.2f}
- Top products: {', '.join(p['name'] for p in top_products[:3])}

Provide one actionable business insight."""
            
            response = await chat.send_message(UserMessage(text=prompt))
            insights.append({
                "type": "ai",
                "title": "AI Insight",
                "value": "Smart Tip",
                "description": response[:200]
            })
        except Exception as e:
            logger.error(f"AI insights error: {e}")
    
    return {"insights": insights}

@ai_router.get("/predict-sales")
async def predict_sales(user: dict = Depends(require_roles("admin"))):
    """Predict next day's sales using simple moving average"""
    trend = await get_sales_trend(14)
    
    if len(trend) < 3:
        return {"prediction": 0, "confidence": "low", "message": "Not enough data"}
    
    # Simple moving average prediction
    recent_sales = [d["sales"] for d in trend[-7:]]
    avg = sum(recent_sales) / len(recent_sales)
    
    # Calculate variance for confidence
    variance = sum((s - avg) ** 2 for s in recent_sales) / len(recent_sales)
    std_dev = variance ** 0.5
    coefficient_of_variation = std_dev / avg if avg > 0 else 1
    
    confidence = "high" if coefficient_of_variation < 0.2 else "medium" if coefficient_of_variation < 0.5 else "low"
    
    return {
        "prediction": round(avg, 2),
        "confidence": confidence,
        "based_on_days": len(recent_sales),
        "trend_data": trend[-7:]
    }

@ai_router.get("/anomalies")
async def detect_anomalies(user: dict = Depends(require_roles("admin"))):
    """Detect unusual sales patterns"""
    trend = await get_sales_trend(30)
    
    if len(trend) < 7:
        return {"anomalies": [], "message": "Not enough data"}
    
    sales = [d["sales"] for d in trend]
    avg = sum(sales) / len(sales)
    std_dev = (sum((s - avg) ** 2 for s in sales) / len(sales)) ** 0.5
    
    anomalies = []
    for day_data in trend:
        if std_dev > 0:
            z_score = (day_data["sales"] - avg) / std_dev
            if abs(z_score) > 2:
                anomaly_type = "spike" if z_score > 0 else "drop"
                anomalies.append({
                    "date": day_data["date"],
                    "sales": day_data["sales"],
                    "type": anomaly_type,
                    "deviation": f"{abs(z_score):.1f} standard deviations"
                })
    
    return {"anomalies": anomalies, "average_sales": round(avg, 2)}

@ai_router.get("/wait-time/{order_id}")
async def predict_wait_time(order_id: str):
    """AI-powered wait time prediction based on order items and kitchen load"""
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Count active orders in kitchen (sent, preparing)
    active_orders = await db.orders.count_documents({"status": {"$in": ["sent", "preparing"]}})
    
    # Get position in queue
    orders_ahead = await db.orders.count_documents({
        "status": {"$in": ["sent", "preparing"]},
        "created_at": {"$lt": order.get("created_at", "")}
    })
    
    # Calculate base prep time (2-3 min per item)
    total_items = sum(item.get("quantity", 1) for item in order.get("items", []))
    base_time = total_items * 2.5  # 2.5 min per item average
    
    # Add queue delay (3 min per order ahead)
    queue_delay = orders_ahead * 3
    
    # Kitchen load factor
    load_factor = 1.0 + (active_orders * 0.1)  # 10% slower per active order
    
    estimated_minutes = int((base_time + queue_delay) * load_factor)
    estimated_minutes = max(3, min(estimated_minutes, 45))  # Between 3-45 min
    
    # Determine status message
    if order.get("status") == "completed":
        status_message = "Your order is ready!"
        estimated_minutes = 0
    elif order.get("status") == "preparing":
        status_message = "Chef is preparing your order"
        estimated_minutes = max(2, estimated_minutes // 2)
    elif order.get("status") == "sent":
        status_message = "Your order is in the queue"
    else:
        status_message = "Order received"
    
    return {
        "order_id": order_id,
        "estimated_minutes": estimated_minutes,
        "orders_ahead": orders_ahead,
        "active_kitchen_orders": active_orders,
        "total_items": total_items,
        "status_message": status_message,
        "confidence": "high" if active_orders < 5 else "medium" if active_orders < 10 else "low"
    }

@ai_router.get("/customer-recommendations")
async def get_customer_recommendations():
    """Get popular items for customer display recommendations"""
    # Get top selling products
    orders = await db.orders.find({"status": "paid"}).to_list(500)
    
    product_sales = {}
    for order in orders:
        for item in order.get("items", []):
            product_id = item.get("product_id")
            product_name = item.get("product_name", "Unknown")
            qty = item.get("quantity", 0)
            price = item.get("unit_price", 0)
            
            if product_id not in product_sales:
                product_sales[product_id] = {
                    "product_id": product_id,
                    "name": product_name,
                    "quantity": 0,
                    "price": price
                }
            product_sales[product_id]["quantity"] += qty
    
    # Sort by quantity sold
    sorted_products = sorted(product_sales.values(), key=lambda x: x["quantity"], reverse=True)
    
    # Get product images
    recommendations = []
    for product in sorted_products[:6]:
        db_product = await db.products.find_one({"id": product["product_id"]}, {"_id": 0})
        if db_product:
            recommendations.append({
                "id": product["product_id"],
                "name": product["name"],
                "price": db_product.get("price", product["price"]),
                "image_url": db_product.get("image_url", ""),
                "category": db_product.get("category", ""),
                "sold_count": product["quantity"]
            })
    
    # If not enough from sales, add from products
    if len(recommendations) < 4:
        products = await db.products.find({"is_available": True}, {"_id": 0}).limit(6).to_list(6)
        for p in products:
            if not any(r["id"] == p["id"] for r in recommendations):
                recommendations.append({
                    "id": p["id"],
                    "name": p["name"],
                    "price": p["price"],
                    "image_url": p.get("image_url", ""),
                    "category": p.get("category", ""),
                    "sold_count": 0
                })
    
    return {"recommendations": recommendations[:6]}

@ai_router.get("/todays-specials")
async def get_todays_specials():
    """Get today's special items for promotion display"""
    # Get random selection of products for specials
    products = await db.products.find({"is_available": True}, {"_id": 0}).to_list(100)
    
    import random
    specials = random.sample(products, min(4, len(products)))
    
    # Add discount info (simulated)
    for i, special in enumerate(specials):
        discount = random.choice([10, 15, 20, 25])
        special["discount_percent"] = discount
        special["original_price"] = special["price"]
        special["discounted_price"] = round(special["price"] * (1 - discount/100), 2)
        special["badge"] = random.choice(["Chef's Pick", "Popular", "New", "Limited Time"])
    
    return {
        "specials": specials,
        "promo_message": "Today's Special Offers!",
        "valid_until": "End of Day"
    }

# ==================== WEBSOCKET ROUTES ====================

@app.websocket("/ws/kitchen")
async def kitchen_websocket(websocket: WebSocket):
    await manager.connect(websocket, "kitchen")
    try:
        while True:
            data = await websocket.receive_text()
            # Handle any incoming messages from kitchen
            message = json.loads(data)
            if message.get("type") == "status_update":
                order_id = message.get("order_id")
                new_status = message.get("status")
                if order_id and new_status:
                    await db.orders.update_one(
                        {"id": order_id},
                        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
                    )
                    await manager.broadcast({"type": "order_update", "order_id": order_id, "status": new_status}, "kitchen")
    except WebSocketDisconnect:
        manager.disconnect(websocket, "kitchen")

@app.websocket("/ws/customer")
async def customer_websocket(websocket: WebSocket):
    await manager.connect(websocket, "customer")
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, "customer")

# ==================== STARTUP & SHUTDOWN ====================

@app.on_event("startup")
async def startup_event():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.products.create_index("id", unique=True)
    await db.products.create_index("category")
    await db.categories.create_index("name_lower", unique=True)
    await db.tables.create_index("id", unique=True)
    await db.tables.create_index("table_number", unique=True)
    await db.orders.create_index("id", unique=True)
    await db.orders.create_index("table_id")
    await db.orders.create_index("status")
    await db.orders.create_index("is_online")
    await db.orders.create_index("order_type")
    await db.payments.create_index("id", unique=True)
    await db.payment_transactions.create_index("session_id")
    
    # Seed admin user
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@smartserve.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "name": "Admin",
            "email": admin_email,
            "password_hash": hashed,
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    
    # Seed sample products if none exist
    product_count = await db.products.count_documents({})
    if product_count == 0:
        sample_products = [
            {"id": str(uuid.uuid4()), "name": "Classic Burger", "category": "Burgers", "price": 12.99, "description": "Juicy beef patty with fresh toppings", "image_url": "https://images.pexels.com/photos/2271107/pexels-photo-2271107.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Cheese Burger", "category": "Burgers", "price": 14.99, "description": "Double cheese with our signature sauce", "image_url": "https://images.pexels.com/photos/1108117/pexels-photo-1108117.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Margherita Pizza", "category": "Pizza", "price": 16.99, "description": "Classic Italian with fresh basil", "image_url": "https://images.pexels.com/photos/2147491/pexels-photo-2147491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Pepperoni Pizza", "category": "Pizza", "price": 18.99, "description": "Loaded with premium pepperoni", "image_url": "https://images.pexels.com/photos/803290/pexels-photo-803290.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Caesar Salad", "category": "Salads", "price": 10.99, "description": "Crisp romaine with parmesan", "image_url": "https://images.pexels.com/photos/1211887/pexels-photo-1211887.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Grilled Chicken", "category": "Main Course", "price": 19.99, "description": "Herb-marinated chicken breast", "image_url": "https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "French Fries", "category": "Sides", "price": 5.99, "description": "Crispy golden fries", "image_url": "https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Onion Rings", "category": "Sides", "price": 6.99, "description": "Beer-battered onion rings", "image_url": "https://images.pexels.com/photos/1893555/pexels-photo-1893555.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Coca Cola", "category": "Beverages", "price": 2.99, "description": "Classic refreshment", "image_url": "https://images.pexels.com/photos/2983100/pexels-photo-2983100.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Fresh Lemonade", "category": "Beverages", "price": 4.99, "description": "House-made fresh lemonade", "image_url": "https://images.pexels.com/photos/96974/pexels-photo-96974.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Chocolate Cake", "category": "Desserts", "price": 8.99, "description": "Rich chocolate layer cake", "image_url": "https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "name": "Cheesecake", "category": "Desserts", "price": 9.99, "description": "New York style cheesecake", "image_url": "https://images.pexels.com/photos/1126359/pexels-photo-1126359.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", "is_available": True, "variants": [], "created_at": datetime.now(timezone.utc).isoformat()},
        ]
        await db.products.insert_many(sample_products)
        logger.info("Sample products seeded")
    
    # Seed sample tables if none exist
    table_count = await db.tables.count_documents({})
    if table_count == 0:
        sample_tables = [
            {"id": str(uuid.uuid4()), "table_number": i, "seats": 4 if i <= 6 else 6, "status": "free", "current_order_id": None, "created_at": datetime.now(timezone.utc).isoformat()}
            for i in range(1, 13)
        ]
        await db.tables.insert_many(sample_tables)
        logger.info("Sample tables seeded")

    # Seed mock customer visits/orders for current month (for dashboard/report demos)
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    paid_this_month = await db.orders.count_documents({
        "status": "paid",
        "created_at": {"$gte": month_start}
    })

    target_monthly_visits = 90
    if paid_this_month < target_monthly_visits:
        products = await db.products.find({"is_available": True}, {"_id": 0}).to_list(200)
        tables = await db.tables.find({}, {"_id": 0, "id": 1}).to_list(100)

        if products and tables:
            to_seed = target_monthly_visits - paid_this_month
            mock_orders = []
            mock_payments = []
            mock_transactions = []

            for _ in range(to_seed):
                table = random.choice(tables)
                item_count = random.randint(1, 4)
                chosen_products = random.sample(products, k=min(item_count, len(products)))

                items = []
                total = 0.0
                for product in chosen_products:
                    qty = random.randint(1, 3)
                    unit_price = float(product.get("price", 0))
                    items.append({
                        "product_id": product["id"],
                        "product_name": product["name"],
                        "quantity": qty,
                        "unit_price": unit_price,
                        "variants": [],
                        "notes": ""
                    })
                    total += qty * unit_price

                # Random timestamps across this month
                day = random.randint(1, max(1, now.day))
                hour = random.randint(9, 22)
                minute = random.randint(0, 59)
                created_dt = now.replace(day=day, hour=hour, minute=minute, second=0, microsecond=0)
                created_at = created_dt.isoformat()

                order_id = str(uuid.uuid4())
                payment_id = str(uuid.uuid4())
                transaction_id = str(uuid.uuid4())

                mock_orders.append({
                    "id": order_id,
                    "table_id": table["id"],
                    "items": items,
                    "total": round(total, 2),
                    "status": "paid",
                    "created_by": "seed-system",
                    "created_at": created_at,
                    "updated_at": created_at
                })

                method = random.choice(["cash", "card", "upi"])
                mock_payments.append({
                    "id": payment_id,
                    "order_id": order_id,
                    "method": method,
                    "amount": round(total, 2),
                    "status": "completed",
                    "processed_by": "seed-system",
                    "created_at": created_at
                })

                mock_transactions.append({
                    "id": transaction_id,
                    "order_id": order_id,
                    "session_id": None,
                    "method": method,
                    "amount": round(total, 2),
                    "currency": "usd",
                    "status": "completed",
                    "payment_status": "paid",
                    "created_at": created_at
                })

            if mock_orders:
                await db.orders.insert_many(mock_orders)
                await db.payments.insert_many(mock_payments)
                await db.payment_transactions.insert_many(mock_transactions)
                logger.info(f"Mock monthly paid orders seeded: {len(mock_orders)}")
    
    # Write test credentials
    memory_dir = ROOT_DIR.parent / "memory"
    memory_dir.mkdir(parents=True, exist_ok=True)
    with open(memory_dir / "test_credentials.md", "w") as f:
        f.write(f"""# SmartServe Test Credentials

## Admin User
- Email: {admin_email}
- Password: {admin_password}
- Role: admin

## Auth Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
""")
    
    logger.info("SmartServe POS API started")

@app.on_event("shutdown")
async def shutdown_event():
    client.close()

# Root endpoint - defined before including subrouters
@api_router.get("/")
async def root():
    return {"message": "SmartServe POS API", "version": "1.0.0"}

# Include routers
api_router.include_router(auth_router)
api_router.include_router(products_router)
api_router.include_router(tables_router)
api_router.include_router(orders_router)
api_router.include_router(online_orders_router)
api_router.include_router(kitchen_router)
api_router.include_router(payments_router)
api_router.include_router(reports_router)
api_router.include_router(ai_router)

app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[FRONTEND_ORIGIN],
    allow_methods=["*"],
    allow_headers=["*"],
)
