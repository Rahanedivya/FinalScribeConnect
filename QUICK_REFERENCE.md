# Quick Reference - Eligibility Filtering Feature

## 🎯 What Users See

### Students

#### When Browsing Volunteers
```
Volunteer Name: Raj Kumar
Education Level: 📚 BTech
Subject Expertise: ⚠️ Expert in: Programming, Computer Science

✅ Eligible - You can send requests to this volunteer
[Show Contact Info] ← Button is ENABLED (GREEN)
```

#### When Sending a Scribe Request
```
Step 1: Exam Details
├─ Your Academic Profile
├─ Education Level: BTech
├─ Stream: Computer Engineering
└─ 💡 Volunteers matched based on education level & subject expertise
```

#### In Request Review
```
I am requesting a scribe for:
Subject: Database Design
Education Level: BTech (Your level - shown for reference)
```

### Volunteers

#### In Volunteer Profile (Edit)
```
Personal Information:
├─ Education Level: [Dropdown selection]
│  └─ Options: 10th, 12th, Diploma, BBA, BSc, BA, BTech, BE, MBA, MTech, MSc, MA, PhD
├─ Subject Expertise:
│  └─ [Add subjects you're expert in - you WON'T get requests for these]
└─ Availability Status: [available / busy / unavailable]
```

#### When Viewing Incoming Requests
```
TAB 1: Active Requests (3)
├─ Request from: Student Name
├─ Subject: Maths
├─ Date: April 15, 2026 (5 days remaining)
├─ Status: Pending
└─ [✓ Accept] [✗ Decline]

TAB 2: Past Requests (2)
├─ Request from: Another Student
├─ Subject: Physics
├─ Date: March 20, 2026 (Expired)
├─ Status: Pending
└─ [Expired Request] ← Button DISABLED
```

---

## 🔧 Database Fields Added

### Student Collection
```javascript
{
  ...existing fields,
  educationLevel: String,      // Required
  stream: String,              // Optional (Science, Commerce, etc.)
}
```

### Volunteer Collection
```javascript
{
  ...existing fields,
  educationLevel: String,           // Required
  subjectExpertise: [String],       // Array of expert subjects
  availabilityStatus: String,       // 'available', 'busy', 'unavailable'
}
```

### Request Collection
```javascript
{
  ...existing fields,
  subject: String,                  // Exam subject
  student_education_level: String,  // Stored for audit trail
}
```

---

## 🚀 API Endpoints

### For Students

#### Get Available Volunteers
```
GET /api/v1/volunteers
Headers: Authorization: Bearer {token}

Response includes:
- educationLevel (purple badge)
- subjectExpertise (warning icon)
- canSendRequest: true/false
- eligibilityMessage: "You can send..." or "Cannot send because..."
```

#### Send Request
```
POST /api/v1/students/requests
Body: {
  subject: "Database Design",
  examType: "Final",
  examDate: "2026-04-15",
  examTime: "10:00",
  duration: "3 hours",
  requirements: "Need to write answers in English"
}

Validations:
✓ Exam date must be future
✓ All fields required
✓ Subject stored for matching
```

### For Volunteers

#### Get Incoming Requests
```
GET /api/v1/volunteers/incoming
Headers: Authorization: Bearer {token}

Response: {
  activeRequests: [
    {
      _id, subject, examDate, daysRemaining,
      isPastRequest: false, canAccept: true
    }
  ],
  pastRequests: [
    {
      _id, subject, examDate, daysRemaining,
      isPastRequest: true, canAccept: false
    }
  ]
}
```

#### Accept Request
```
POST /api/v1/volunteers/accept/{requestId}
Headers: Authorization: Bearer {token}

Validations:
✓ Exam date >= today
✓ Volunteer education < student education
✓ Exam subject ∉ volunteer expertise
✓ Volunteer status = 'available'

If any fails: 400 Bad Request with reason
```

---

## 📊 Eligibility Logic

### The Three Checks

```javascript
if (volunteerEducationLevel >= studentEducationLevel) {
  // ❌ FAIL: Volunteer too qualified
  return "Scribe qualification too high";
}

if (volunteerSubjectExpertise.includes(examSubject)) {
  // ❌ FAIL: Volunteer is expert
  return "Scribe is subject expert";
}

if (volunteerAvailabilityStatus !== 'available') {
  // ❌ FAIL: Volunteer not available
  return "Scribe is not available";
}

// ✅ PASS: Eligible for request
```

### Education Hierarchy

1st ← Lowest qualification | Highest qualification → 7th

```
1: 10th
2: 12th
3: Diploma
4: BBA, BSc, BA (all = 4)
5: BTech, BE (all = 5)
6: MBA, MTech, MSc, MA (all = 6)
7: PhD
```

**Rule:** Volunteer level < Student level (strictly less)

---

## 💡 Common Scenarios

### ✅ Request Gets Sent

```
Student: BTech
Volunteer: Diploma
Requests permission for: Programming
Volunteer isn't expert in: Programming

Result: ✅ ELIGIBLE
```

### ❌ Request Gets Blocked

```
Student: 12th
Volunteer: BTech (too high)
Requests permission for: Maths
Volunteer isn't expert in: Maths

Result: ❌ NOT ELIGIBLE - "Qualification too high"
```

### ❌ Request Gets Blocked

```
Student: BTech
Volunteer: BSc (same level)
Requests permission for: Programming

Result: ❌ NOT ELIGIBLE - "Qualification too high"
```

### ❌ Request Gets Blocked

```
Student: BTech
Volunteer: Diploma (lower education) ✓
Requests permission for: Programming
Volunteer IS expert in: Programming

Result: ❌ NOT ELIGIBLE - "Subject expert"
```

### ❌ Request Gets Blocked

```
Student: BTech
Volunteer: Diploma (lower education) ✓
Requests permission for: Physics
Volunteer not expert in: Physics ✓
Volunteer status: busy

Result: ❌ NOT ELIGIBLE - "Not available"
```

---

## 🎮 Testing Quick Checks

### Test Eligibility Filter

1. **Create Test Data:**
   - Student A: BTech education, wants help with Maths
   - Volunteer X: Diploma (lower) ✓
   - Volunteer Y: BTech (same) ✗
   - Volunteer Z: MBA (higher) ✗

2. **Expected Result:**
   - Student A can request from Volunteer X only
   - Volunteer Y and Z should be marked ❌ Not Eligible

3. **Verify UI:**
   - Green ✅ badge on Volunteer X
   - Red ❌ badge on Volunteer Y ("Qualification too high")
   - Red ❌ badge on Volunteer Z ("Qualification too high")

### Test Subject Expertise

1. **Create Test Data:**
   - Student: BTech wants Maths "Mathematical Analysis"
   - Volunteer: Diploma, expert in [Mathematics]

2. **Expected Result:**
   - Red ❌ badge with message "Subject expert"

3. **Verify:**
   - Contact button disabled
   - Cannot send request

### Test Past Request Handling

1. **Create Test Data:**
   - Request with exam date: 2026-03-20 (PAST)
   - Request with exam date: 2026-04-20 (ACTIVE)

2. **Expected Result:**
   - "Past Requests" tab shows March request
   - "Active Requests" tab shows April request
   - Past request buttons disabled
   - Active request buttons enabled

---

## 🐛 Troubleshooting

### Issue: "Education level not showing"
- **Check:** Student profile has educationLevel saved
- **Fix:** Save profile with education level selected

### Issue: "Volunteers all marked ineligible"
- **Check:** Student's education level is highest (PhD)
- **Check:** All volunteers same or higher level
- **Fix:** Create volunteer with lower education level

### Issue: "Eligible volunteer still blocked"
- **Check:** Volunteer has subject in expertise list
- **Check:** Subject name matches exactly (case-sensitive)
- **Fix:** Add subject to expertise correctly or check spelling

### Issue: "Past request showing as active"
- **Check:** Current date vs exam date
- **Check:** Server time is correct
- **Fix:** Verify system clock synchronization

---

## 📞 Support

### For Students
- Question: "Why can't I see this volunteer?"
- Answer: Check the ❌ badge for reason (qualification/expertise/availability)

### For Volunteers
- Question: "Why don't I get requests for Subject X?"
- Answer: Check if you marked it in "Subject Expertise" - you won't get requests there

### For Admins
- Question: "How to verify eligibility logic?"
- Answer: Check request logs for `student_education_level` and run test scenarios

---

**Last Updated:** March 31, 2026  
**Feature Status:** ✅ Production Ready
