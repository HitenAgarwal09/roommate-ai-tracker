from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class BillCreate(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    dueDate: str
    status: Optional[str] = "pending"
    paidById: Optional[str] = None
    splitRule: Optional[str] = "equal"
    customShares: Optional[Dict[str, float]] = None
    notes: Optional[str] = ""
    isRecurring: Optional[bool] = True
    actorName: Optional[str] = "Roommate"


class BillUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    dueDate: Optional[str] = None
    status: Optional[str] = None
    paidById: Optional[str] = None
    splitRule: Optional[str] = None
    customShares: Optional[Dict[str, float]] = None
    notes: Optional[str] = None
    disputeNote: Optional[str] = None
    actorName: Optional[str] = "Roommate"


class ExpenseCreate(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    paidById: str
    date: Optional[str] = None
    splitRule: Optional[str] = "equal"
    splitWithIds: Optional[List[str]] = None
    customWeights: Optional[Dict[str, float]] = None
    notes: Optional[str] = ""
    actorName: Optional[str] = "Roommate"


class ExpenseUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    paidById: Optional[str] = None
    date: Optional[str] = None
    splitRule: Optional[str] = None
    splitWithIds: Optional[List[str]] = None
    customWeights: Optional[Dict[str, float]] = None
    notes: Optional[str] = None
    disputeNote: Optional[str] = None
    actorName: Optional[str] = "Roommate"


class ChoreCreate(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = Field(default="General")
    assignedRoommateId: str
    dueDate: str
    cadence: Optional[str] = "Weekly"
    karmaPoints: Optional[int] = 15
    description: Optional[str] = ""
    actorName: Optional[str] = "Roommate"


class SettleRequest(BaseModel):
    fromId: str
    toId: str
    amount: float = Field(..., gt=0)
    paymentMethod: Optional[str] = "UPI / Bank Transfer"
    actorName: Optional[str] = "Roommate"


class DisputeRequest(BaseModel):
    disputeNote: str = Field(..., min_length=2)
    actorName: Optional[str] = "Roommate"


class SignupRequest(BaseModel):
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=4)
    phone: Optional[str] = "+91 98765 00000"
    paymentHandle: Optional[str] = "user@upi"
    role: Optional[str] = "Roommate"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=1)


class CreateHouseholdRequest(BaseModel):
    memberId: str
    name: str = Field(..., min_length=2)
    address: str = Field(..., min_length=2)
    monthlyRent: float = Field(..., gt=0)
    wifiName: Optional[str] = "Flat_5G_WiFi"
    wifiPassword: Optional[str] = "welcome2026"
    room: Optional[str] = "Master Bedroom"
    roomSqFt: Optional[int] = 200


class JoinHouseholdRequest(BaseModel):
    memberId: str
    inviteCode: str = Field(..., min_length=3)
    room: Optional[str] = "Private Bedroom"
    roomSqFt: Optional[int] = 175


class PantryItemCreate(BaseModel):
    name: str = Field(..., min_length=1)
    quantity: Optional[str] = "1 item"
    category: Optional[str] = "Produce"
    expiresOn: str
    purchasedBy: Optional[str] = None
    shared: Optional[bool] = True
    householdId: Optional[str] = "house-101"
    actorName: Optional[str] = "Roommate"


class ChoreSwapRequest(BaseModel):
    newRoommateId: str
    actorName: Optional[str] = "Roommate"


class RentShareItem(BaseModel):
    memberId: str
    rentSharePercent: int = Field(..., ge=0, le=100)
    roomSqFt: Optional[int] = Field(default=None, ge=1)


class RentSharesUpdateRequest(BaseModel):
    shares: List[RentShareItem]
    actorName: Optional[str] = "Roommate"


class ReminderDispatchRequest(BaseModel):
    householdId: Optional[str] = "house-101"
    billId: Optional[str] = None
    actorName: Optional[str] = "Roommate"
