# GPI Inspection Portal – Backend API Documentation

Base URL: `http://localhost:4000/api` (or `http://localhost:3000/api`)

---

## Table of Contents

1. [Authentication APIs (`/auth`)](#1-authentication-apis-auth)
2. [Captcha APIs (`/captcha`)](#2-captcha-apis-captcha)
3. [User / Inspection Officer Management APIs (`/users`)](#3-user--inspection-officer-management-apis-users)
4. [Institute Management APIs (`/institutes`)](#4-institute-management-apis-institutes)
5. [Industry Management APIs (`/industries`)](#5-industry-management-apis-industries)
6. [Sector Management APIs (`/sectors`)](#6-sector-management-apis-sectors)
7. [SPCB Management APIs (`/spcbs`)](#7-spcb-management-apis-spcbs)
8. [Master Data APIs (`/master-data`)](#8-master-data-apis-master-data)

---

## 1. Authentication APIs (`/auth`)

### 1.1 User Login
- **Method:** `POST`
- **Route:** `/auth/login`
- **Auth Required:** No
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "email": "cpcb.it@gmail.com",
  "password": "Cpcb@2026"
}
```
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "email": "cpcb.it@gmail.com",
      "userRoleId": 1
    }
  }
}
```

---

### 1.2 Refresh Access Token
- **Method:** `POST`
- **Route:** `/auth/refresh`
- **Auth Required:** No
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "refreshToken": "eyJhbGciOi..."
}
```
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Tokens refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "eyJhbGciOi..."
  }
}
```

---

### 1.3 Logout
- **Method:** `POST`
- **Route:** `/auth/logout`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "refreshToken": "eyJhbGciOi..."
}
```
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Logged out successfully"
}
```

---

### 1.4 Get Profile
- **Method:** `GET`
- **Route:** `/auth/profile`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Profile retrieved successfully",
  "data": {
    "id": 1,
    "email": "cpcb.it@gmail.com",
    "fName": "System",
    "lName": "Administrator",
    "userRoleId": 1
  }
}
```

---

## 2. Captcha APIs (`/captcha`)

### 2.1 Generate SVG Captcha
- **Method:** `GET`
- **Route:** `/captcha/generate`
- **Auth Required:** No
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Captcha generated successfully",
  "data": {
    "key": "uuid-v4-captcha-key",
    "svg": "<svg xmlns=...</svg>"
  }
}
```

---

## 3. User / Inspection Officer Management APIs (`/users`)

### 3.1 Create User / Inspection Officer
- **Method:** `POST`
- **Route:** `/users`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "fName": "Rajesh",
  "lName": "Sharma",
  "designation": "Senior Scientist",
  "email": "rajesh.sharma@cpcb.gov.in",
  "mobile": "9876543210",
  "userRoleId": 1,
  "instituteId": 1,
  "spcbId": null,
  "sectorId": null,
  "password": "Officer@2026",
  "confirmPassword": "Officer@2026",
  "address": "Parivesh Bhawan, East Arjun Nagar",
  "state": "Delhi",
  "district": "East Delhi",
  "pincode": "110032",
  "status": true
}
```
- **Response Success (201 Created):**
```json
{
  "statusCode": 201,
  "message": "Inspection officer created successfully",
  "data": {
    "id": 2,
    "email": "rajesh.sharma@cpcb.gov.in",
    "mobile": "9876543210",
    "userRoleId": 1,
    "fName": "Rajesh",
    "lName": "Sharma",
    "status": true,
    "userDetail": {
      "designation": "Senior Scientist",
      "address": "Parivesh Bhawan, East Arjun Nagar",
      "state": "Delhi",
      "district": "East Delhi",
      "pincode": "110032",
      "instituteId": 1
    }
  }
}
```

---

### 3.2 List All Users / Inspection Officers
- **Method:** `GET`
- **Route:** `/users`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Users retrieved successfully",
  "data": [ ... ]
}
```

---

### 3.3 Get User Details by ID
- **Method:** `GET`
- **Route:** `/users/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "User details retrieved successfully",
  "data": { ... }
}
```

---

### 3.4 Update User / Inspection Officer
- **Method:** `PUT`
- **Route:** `/users/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:** (Partial or complete payload)
```json
{
  "fName": "Rajesh",
  "lName": "Kumar",
  "designation": "Principal Scientist",
  "mobile": "9876543210",
  "address": "Updated Address Line 1",
  "state": "Delhi",
  "district": "Central Delhi",
  "pincode": "110001",
  "status": true
}
```

---

### 3.5 Toggle User Status (Activate/Deactivate)
- **Method:** `PATCH`
- **Route:** `/users/:id/status`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "status": false
}
```

---

### 3.6 Delete User
- **Method:** `DELETE`
- **Route:** `/users/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:** None

---

## 4. Institute Management APIs (`/institutes`)

### 4.1 Add Institute
- **Method:** `POST`
- **Route:** `/institutes`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "name": "IIT Roorkee Environmental Cell",
  "email": "envcell@iitr.ac.in",
  "address": "Roorkee, Haridwar",
  "state": "Uttarakhand",
  "district": "Haridwar",
  "pincode": "247667",
  "status": true
}
```

---

### 4.2 List All Institutes
- **Method:** `GET`
- **Route:** `/institutes`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:** None

---

### 4.3 Get Institute by ID
- **Method:** `GET`
- **Route:** `/institutes/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 4.4 Update Institute
- **Method:** `PUT`
- **Route:** `/institutes/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "name": "IIT Roorkee Center of Excellence",
  "email": "coe@iitr.ac.in",
  "address": "Roorkee, Uttarakhand",
  "state": "Uttarakhand",
  "district": "Haridwar",
  "pincode": "247667",
  "status": true
}
```

---

### 4.5 Toggle Institute Status
- **Method:** `PATCH`
- **Route:** `/institutes/:id/status`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "status": false
}
```

---

### 4.6 Delete Institute
- **Method:** `DELETE`
- **Route:** `/institutes/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

## 5. Industry Management APIs (`/industries`)

### 5.1 Add Industry
- **Method:** `POST`
- **Route:** `/industries`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "name": "Ganga Paper Mills Ltd",
  "unitCode": "IND-UP-2026-001",
  "state": "Uttar Pradesh",
  "district": "Kanpur Nagar",
  "regionalOffice": "Kanpur Regional Office",
  "sectorId": 1,
  "operationalStatus": "Operational",
  "allocatedToId": 1,
  "tributary": "Ganga Main Stem",
  "status": true
}
```

---

### 5.2 List All Industries
- **Method:** `GET`
- **Route:** `/industries`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 5.3 Get Industry by ID
- **Method:** `GET`
- **Route:** `/industries/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 5.4 Update Industry
- **Method:** `PUT`
- **Route:** `/industries/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "name": "Ganga Paper Mills Ltd - Unit 2",
  "unitCode": "IND-UP-2026-001",
  "state": "Uttar Pradesh",
  "district": "Kanpur Nagar",
  "regionalOffice": "Kanpur RO",
  "sectorId": 1,
  "operationalStatus": "Operational",
  "allocatedToId": 1,
  "tributary": "Ganga Main Stem",
  "status": true
}
```

---

### 5.5 Toggle Industry Status
- **Method:** `PATCH`
- **Route:** `/industries/:id/status`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "status": false
}
```

---

### 5.6 Delete Industry
- **Method:** `DELETE`
- **Route:** `/industries/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

## 6. Sector Management APIs (`/sectors`)

### 6.1 Add Sector
- **Method:** `POST`
- **Route:** `/sectors`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "name": "Pulp & Paper",
  "status": true
}
```

---

### 6.2 List All Sectors
- **Method:** `GET`
- **Route:** `/sectors`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 6.3 Get Sector by ID
- **Method:** `GET`
- **Route:** `/sectors/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 6.4 Update Sector
- **Method:** `PUT`
- **Route:** `/sectors/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "name": "Pulp & Paper Industry",
  "status": true
}
```

---

### 6.5 Toggle Sector Status
- **Method:** `PATCH`
- **Route:** `/sectors/:id/status`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "status": false
}
```

---

### 6.6 Delete Sector
- **Method:** `DELETE`
- **Route:** `/sectors/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

## 7. SPCB Management APIs (`/spcbs`)

### 7.1 Add SPCB
- **Method:** `POST`
- **Route:** `/spcbs`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "name": "Uttar Pradesh Pollution Control Board",
  "email": "info@uppcb.com",
  "address": "TC-12V, Vibhuti Khand, Gomti Nagar, Lucknow",
  "state": "Uttar Pradesh",
  "contactNo": "9415000000",
  "status": true
}
```

---

### 7.2 List All SPCBs
- **Method:** `GET`
- **Route:** `/spcbs`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 7.3 Get SPCB by ID
- **Method:** `GET`
- **Route:** `/spcbs/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

### 7.4 Update SPCB
- **Method:** `PUT`
- **Route:** `/spcbs/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "name": "UPPCB Head Office",
  "email": "contact@uppcb.com",
  "address": "Vibhuti Khand, Lucknow",
  "state": "Uttar Pradesh",
  "contactNo": "9415000000",
  "status": true
}
```

---

### 7.5 Toggle SPCB Status
- **Method:** `PATCH`
- **Route:** `/spcbs/:id/status`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)
- **Request Body:**
```json
{
  "status": false
}
```

---

### 7.6 Delete SPCB
- **Method:** `DELETE`
- **Route:** `/spcbs/:id`
- **Auth Required:** Yes (`Authorization: Bearer <token>`)

---

## 8. Master Data APIs (`/master-data`)

### 8.1 Get States Dropdown List
- **Method:** `GET`
- **Route:** `/master-data/states`
- **Auth Required:** No
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "States retrieved successfully",
  "data": [
    { "id": 1, "name": "Andhra Pradesh", "code": "AP" },
    { "id": 3, "name": "Delhi", "code": "DL" },
    { "id": 9, "name": "Uttarakhand", "code": "UK" },
    { "id": 10, "name": "Uttar Pradesh", "code": "UP" }
  ]
}
```

---

### 8.2 Get Districts (Dependent Dropdown by State)
- **Method:** `GET`
- **Route:** `/master-data/districts?stateId=10` (or `?stateName=Uttar Pradesh`)
- **Auth Required:** No
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Districts retrieved successfully",
  "data": [
    { "id": 109, "name": "Agra", "stateId": 10 },
    { "id": 110, "name": "Kanpur Nagar", "stateId": 10 },
    { "id": 111, "name": "Lucknow", "stateId": 10 },
    { "id": 112, "name": "Varanasi", "stateId": 10 }
  ]
}
```

---

### 8.3 Get Tributaries (River Basin) Dropdown List
- **Method:** `GET`
- **Route:** `/master-data/tributaries`
- **Auth Required:** No
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Tributaries retrieved successfully",
  "data": [
    { "id": 1, "name": "Ganga Main Stem" },
    { "id": 2, "name": "Yamuna" },
    { "id": 3, "name": "Ramganga" },
    { "id": 4, "name": "Kali East" },
    { "id": 5, "name": "Ghaghra" },
    { "id": 6, "name": "Gandak" },
    { "id": 7, "name": "Kosi" },
    { "id": 8, "name": "Sone" },
    { "id": 9, "name": "Damodar" }
  ]
}
```

---

### 8.4 Get Operational Statuses Dropdown List
- **Method:** `GET`
- **Route:** `/master-data/operational-statuses`
- **Auth Required:** No
- **Request Body:** None
- **Response Success (200 OK):**
```json
{
  "statusCode": 200,
  "message": "Operational statuses retrieved successfully",
  "data": [
    { "id": "OPERATIONAL", "name": "Operational" },
    { "id": "NON_OPERATIONAL", "name": "Non-Operational" },
    { "id": "TEMPORARILY_CLOSED", "name": "Temporarily Closed" },
    { "id": "PERMANENTLY_CLOSED", "name": "Permanently Closed" }
  ]
}
```
