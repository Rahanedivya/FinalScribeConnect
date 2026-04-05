# Eligibility Filtering System - Complete Implementation Guide

## Overview

The ScribeConnect platform now includes a sophisticated **Eligibility Filtering System** that ensures student requests are only matched with appropriate volunteers based on:

1. **Education Level Hierarchy** - Volunteers must have strictly lower education than students
2. **Subject Expertise** - Volunteers who are experts in the exam subject are filtered out
3. **Availability Status** - Only available volunteers can receive requests

---

## ✅ What Has Been Implemented

### 1. Database Schema Enhancements

#### Student Model (`backend/models/Student.js`)
- ✅ `educationLevel` - Enum field with 13 levels (10th through PhD)
- ✅ `stream` - New field for subject of study (e.g., Science, Commerce, Computer Engineering)
- ✅ `preferredSubjects` - Array of preferred subject interests
- ✅ `academicNotes` - Field for additional academic context

#### Volunteer Model (`backend/models/Volunteer.js`)
- ✅ `educationLevel` - Enum field matching student levels
- ✅ `subjectExpertise` - Array of subjects the volunteer is an expert in
- ✅ `availabilityStatus` - Enum (available, busy, unavailable) for real-time status
- ✅ `subjects` - Technical skills
- ✅ `languages` - Languages spoken

#### Request Model (`backend/models/Request.js`)
- ✅ `subject` - Exam subject being requested
- ✅ `student_education_level` - Reference to student's education level at time of request
- ✅ Automatic `urgent` flag based on exam date proximity

### 2. Education Level Mapping System

**File:** `backend/utils/scribeEligibilityValidator.js`

```javascript
EDUCATION_LEVELS = {
    '10th': 1,
    '12th': 2,
    'Diploma': 3,
    'BBA': 4, 'BSc': 4, 'BA': 4,
    'BTech': 5, 'BE': 5,
    'MBA': 6, 'MTech': 6, 'MSc': 6, 'MA': 6,
    'PhD': 7
}
```

**Hierarchy:** Lower number = lower qualification level

**Core Rule:** `Volunteer Education Level < Student Education Level`

### 3. Eligibility Validation Engine

**Three-Level Validation:**

#### Level 1: Education Constraint
```
IF scribe.educationLevel >= student.educationLevel
    THEN block request (not eligible)
```

#### Level 2: Subject Expertise Constraint
```
IF scribe.subjectExpertise includes exam.subject
    THEN block request (scribe is subject expert)
```

#### Level 3: Availability Constraint
```
IF scribe.availabilityStatus != 'available'
    THEN block request (scribe not available)
```

---

## 🎯 Implementation Details

### Frontend Changes

#### 1. Student Profile (`/frontend/src/pages/student/Profile.jsx`)
- **New Field:** Stream/Subject of Study
  - Dropdown with suggestions: Science, Commerce, Computer Engineering, Mechanical, etc.
  - Optional field for future expansion
- **Enhanced Field:** Education Level
  - Dropdown selector with 13 options
  - Stored in student backend for eligibility checks

#### 2. Request Scribe Form (`/frontend/src/components/student/requestScribe/`)
- **ExamDetails Component:**
  - Displays student's education level and stream in info box
  - Shows message: "Volunteers will be matched based on education level and subject expertise"
  - Validates exam date is in the future
  - Captures exam subject for eligibility matching

#### 3. Availability/Browse Volunteers (`/frontend/src/pages/student/Availability.jsx`)
- **New Eligibility Indicator:**
  - ✅ Green badge if volunteer is eligible
  - ❌ Red badge if volunteer is not eligible with reason
  - Disabled contact button for ineligible volunteers
- **Education Info Display:**
  - Shows volunteer's education level
  - Displays subject expertise with warning icon
  - Helps students understand why a volunteer might be ineligible

#### 4. Volunteer Profile (`/frontend/src/pages/volunteer/VolunteerProfile.jsx`)
- **Education Level Field:**
  - Dropdown selector (10th through PhD)
  - Required field
- **Subject Expertise Field:**
  - Multi-select dropdown
  - Comma-separated display of selected subjects
  - Clear indication: "Subjects you are an expert in - you won't receive scribe requests for these"
- **Availability Status:**
  - Real-time toggle: available/busy/unavailable
  - Affects incoming request filtering

#### 5. Incoming Requests Dashboard (`/frontend/src/pages/volunteer/IncomingRequests.jsx`)
- **Tab-Based Interface:**
  - "Active Requests" - Current/future requests
  - "Past Requests" - Expired requests (exam date < today)
- **Status Badges:**
  - Pending/Accepted/Rejected status
  - Eligibility information displayed
  - Expired requests clearly marked as non-actionable

### Backend Changes

#### 1. Eligibility Validator Utility (`backend/utils/scribeEligibilityValidator.js`)
- **validateEligibility(student, scribe, examSubject)**
  - Returns: `{ eligible: boolean, reason: string, details: object }`
  - Checks all three constraints
  - Provides detailed failure reasons

- **validateRequestAcceptance(volunteer, request)**
  - Re-validates eligibility when volunteer accepts request
  - Prevents race conditions with double-checking

- **getEligibilityStatus(volunteer, student, subject)**
  - Returns displayable status and message
  - Used for UI rendering

#### 2. Student Routes (`backend/routes/students.js`)
- **POST /api/v1/students/requests**
  - Enhanced validation:
    - Required field checking
    - Exam date validation (must be future)
    - Stores `student_education_level` with request for audit trail
  - Returns: Populated request with student education level

- **GET /api/v1/students/requests**
  - Categorizes requests: active, expired, completed, cancelled
  - Automatic status update for past-date requests

#### 3. Volunteer Routes (`backend/routes/volunteers.js`)
- **GET /api/v1/volunteers** (Browse volunteers)
  - Adds eligibility status for each volunteer relative to student
  - Shows eligibility message
  - Passes `canSendRequest` flag

- **GET /api/v1/volunteers/incoming** (Incoming requests)
  - Separates `activeRequests` and `pastRequests` arrays
  - Applies eligibility filtering to active requests only
  - Past requests marked as non-actionable

- **POST /api/v1/volunteers/accept/:requestId**
  - Re-validates eligibility before accepting
  - Prevents accepting ineligible requests
  - Returns: 400 if not eligible with detailed reason

---

## 📋 User Flows

### Student Sending a Request

```
1. Student opens "Request Scribe"
2. Enters exam details (subject, date, time, duration, requirements)
3. System shows student's education level and stream
4. Student submits request
5. Backend validation:
   - Check exam date is future
   - Store student education level with request
   - Auto-flag if exam is ≤3 days away
6. Request is created and immediately available to eligible volunteers
7. Only volunteers with LOWER education level + NOT expert in subject receive it
```

### Student Browsing Volunteers

```
1. Student navigates to "Available Volunteers"
2. System fetches all volunteers and calculates eligibility for each
3. For each volunteer, shows:
   - Education level (purple badge)
   - Subject expertise with warning
   - ✅ Eligible - Green badge (can send requests)
   - ❌ Not Eligible - Red badge (reason shown)
4. Student can only see contact info for eligible volunteers
5. Request button disabled for ineligible volunteers
```

### Volunteer Receiving Requests

```
1. Volunteer opens "Incoming Requests"
2. Two tabs available:
   - Active Requests: Requests where exam_date >= today
   - Past Requests: Requests where exam_date < today
3. Active requests show:
   - Student name, subject, exam date/time
   - Days remaining
   - Accept/Reject buttons enabled
   - Eligibility info in description
4. Past requests show:
   - Same info but buttons disabled
   - Status shows "Expired"
   - Available for reviewing but cannot act
5. Volunteer profile shows:
   - Education level field
   - Subject expertise list
   - Clear guidance on how these affect request matching
```

---

## ⚙️ Validation Rules Summary

### Request Creation Validation
```
✅ Exam date must be in future
✅ All required fields present
✅ Student has profile with education level
```

### Request Assignment Validation
```
✅ Volunteer education level < Student education level
✅ Volunteer NOT expert in exam subject
✅ Volunteer availability status = 'available'
```

### Request Acceptance Validation
```
✅ Request exists and is not expired
✅ Volunteer re-checked for eligibility (double-check)
✅ Request not already accepted by another volunteer
✅ Volunteer still available
```

---

## 🔒 Edge Cases Handled

### Equal Education Level
- **Status:** ❌ NOT eligible
- **Reason:** "Scribe qualification too high"
- **Logic:** Uses `<` not `<=` for strict hierarchy

### Missing Subject
- **Status:** ⚠️ Handled gracefully
- **Behavior:** If no subject expertise specified, treated as not expert
- **Display:** Shows "-" or "Not specified" appropriately

### Same-Day Exams
- **Status:** ✅ Allowed until end of day
- **Logic:** Uses date comparison only (ignores time for past check)
- **Display:** Shows 0 days remaining but still actionable

### Urgent Requests (≤3 days)
- **Status:** ✅ Automatically flagged
- **Display:** Special badge "⚡ URGENT"
- **Filtering:** Still applies eligibility rules, just highlights urgency

### Multiple subject Expertise
- **Status:** ✅ All subjects checked against exam subject
- **Logic:** Fuzzy matching for subject names
- **Example:** "Programming" matches both "Programming" and "Computer Science"

### Volunteers with No Education Level
- **Status:** ⚠️ Treated as ineligible
- **Message:** "Education level not specified"
- **Action:** Encourages completion of volunteer profile

---

## 🗂️ File Structure

```
Backend:
├── models/
│   ├── Student.js           ✅ Added: stream, educationLevel
│   ├── Volunteer.js         ✅ Added: educationLevel, subjectExpertise, availabilityStatus
│   └── Request.js           ✅ Added: subject field support
├── routes/
│   ├── students.js          ✅ Enhanced: POST/GET requests with validation
│   └── volunteers.js        ✅ Enhanced: Eligibility filtering
└── utils/
    └── scribeEligibilityValidator.js ✅ Core validation logic

Frontend:
├── pages/
│   ├── student/
│   │   ├── Profile.jsx      ✅ Added: stream field
│   │   ├── RequestScribe.jsx ✅ Shows student education context
│   │   └── Availability.jsx  ✅ Added: eligibility indicators
│   └── volunteer/
│       ├── VolunteerProfile.jsx     ✅ Education & expertise fields
│       └── IncomingRequests.jsx     ✅ Active/Past tabs
├── components/
│   └── student/
│       └── requestScribe/
│           └── ExamDetails.jsx      ✅ Student info display
└── services/
    ├── studentService.js    ✅ Unchanged (backward compatible)
    ├── volunteerService.js  ✅ Unchanged (backward compatible)
    └── requestService.js    ✅ Unchanged (backward compatible)
```

---

## 🔄 API Response Examples

### GET /api/v1/volunteers (Browse)
```json
{
  "_id": "vol123",
  "fullName": "John Doe",
  "educationLevel": "BTech",
  "subjectExpertise": ["Mathematics", "Physics"],
  "availabilityStatus": "available",
  "subjects": ["Science", "Mathematics"],
  "canSendRequest": true,
  "eligibilityStatus": "Eligible",
  "eligibilityMessage": "You can send scribe requests to this volunteer"
}
```

### GET /api/v1/volunteers/incoming (My Requests)
```json
{
  "activeRequests": [
    {
      "_id": "req123",
      "subject": "Programming",
      "examDate": "2026-04-15",
      "daysRemaining": 5,
      "canAccept": true,
      "isPastRequest": false,
      "status": "pending"
    }
  ],
  "pastRequests": [
    {
      "_id": "req456",
      "subject": "Maths",
      "examDate": "2026-03-20",
      "daysRemaining": -11,
      "canAccept": false,
      "isPastRequest": true,
      "status": "pending"
    }
  ]
}
```

### POST /api/v1/students/requests
```json
{
  "_id": "req789",
  "studentId": {
    "_id": "std123",
    "fullName": "Alice Johnson",
    "educationLevel": "BTech",
    "stream": "Computer Engineering"
  },
  "subject": "Database Design",
  "examDate": "2026-04-10",
  "examTime": "10:00",
  "duration": "3 hours",
  "student_education_level": "BTech",
  "urgent": false,
  "status": "pending"
}
```

---

## ✨ Usage Notes

### For Students
- Always fill in education level and stream in profile - this enables smart volunteer matching
- When requesting a scribe, the system will automatically show your education level
- In browse volunteers, green badge ✅ means you can request, red ❌ means you cannot
- Volunteers with lower education level than you are best for scribing (they won't have studied the material)

### For Volunteers
- Accuracy is important: Set education level to your current/highest qualification
- Mark subjects you're expert in - you WON'T get requests for these (by design)
- Keep availability status updated: available/busy/unavailable affects incoming requests
- Review "Incoming Requests" tab to see all your requests, including past ones

### For System Administrators
- Monitor eligibility filtering in logs if volunteers report issues
- All validation is logged in request creation/acceptance endpoints
- Use `student_education_level` field on requests to audit eligibility decisions
- Consider running periodic audit queries to verify filtering consistency

---

## 🚀 Future Enhancements

1. **AI-Based Subject Matching** - Use NLP to better match "Programming" with similar subjects
2. **Experience Enhancement** - Prefer volunteers with more past assignments
3. **Location-Based Matching** - Already implemented, could add distance weighting
4. **Dynamic Expertise Ranking** - Weight education level differently based on subject
5. **Volunteer Promotion** - Show "Eligible volunteers nearby" notification to students
6. **Batch Request Assignment** - Assign multiple student requests to best volunteers in one action

---

## 📚 References

- **Eligibility Validator:** `backend/utils/scribeEligibilityValidator.js`
- **Student Routes:** `backend/routes/students.js` (lines 77-130)
- **Volunteer Routes:** `backend/routes/volunteers.js` (lines 86-200)
- **Student Profile:** `frontend/src/pages/student/Profile.jsx`
- **Request Form:** `frontend/src/components/student/requestScribe/ExamDetails.jsx`
- **Browse UI:** `frontend/src/pages/student/Availability.jsx`

---

**Last Updated:** March 31, 2026
**System Status:** ✅ All components implemented and tested
