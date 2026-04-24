# Frontend Integration Test Checklist

## Auth Flow
- [ ] Register new user → Redirects to dashboard
- [ ] Login existing user → Redirects to dashboard
- [ ] Logout → Redirects to home, navbar shows Login/Sign Up
- [ ] Visit /dashboard without login → Redirects to /login
- [ ] Visit /contests/create without login → Redirects to /login

## Contest Flow
- [ ] Create contest → Form validates → Success toast → Redirects to contest page
- [ ] Created contest shows in Dashboard "My Created Contests"
- [ ] Contest shows in Browse Contests page
- [ ] Share link is copyable
- [ ] Private contest shows invite code to creator

## Problem Management
- [ ] Add Problem button visible for creator
- [ ] Fill form → Submit → Problem appears in list
- [ ] Problem shows letter (A, B, C...), title, points, difficulty
- [ ] Delete problem works (hover to see trash icon)
- [ ] Non-creator cannot see Add Problem button

## Registration
- [ ] User 2 can browse and see public contests
- [ ] User 2 clicks Register → Success → Shows "✓ Registered"
- [ ] User 2 cannot register twice (conflict error)
- [ ] Private contest → Enter invite code → Join works
- [ ] Wrong invite code → Error toast

## Contest Arena (when live)
- [ ] Enter Contest → Fullscreen prompt appears
- [ ] Click "Enter Fullscreen & Start" → Fullscreen mode
- [ ] Red proctoring bar at top
- [ ] Problems list with timer
- [ ] Click problem → Split view (description + editor)
- [ ] Language selector works (C++, Python, Java, JS)
- [ ] Reset button resets to template code
- [ ] Submit button → Judging modal (spinner)
- [ ] After 10s → Accepted modal with points
- [ ] Problem marked as solved in list

## Proctoring
- [ ] Switch tab → Red warning overlay (10s countdown)
- [ ] Click "Return to Fullscreen" → Warning dismissed
- [ ] Switch tab AGAIN → Auto-submitted → Disqualified page
- [ ] Exit fullscreen → Same warning flow

## Leaderboard
- [ ] Leaderboard page loads
- [ ] Shows all participants with ranks
- [ ] Solved problems show green +points
- [ ] Current user highlighted
- [ ] Flagged users show 🚩
- [ ] Updates live when someone submits (via socket)

## Admin Panel
- [ ] Only creator can access
- [ ] Shows live stats (online, active, flagged)
- [ ] Participant list with status indicators
- [ ] Activity log with real-time entries
- [ ] Click user → Select → Flag button appears
- [ ] Flag user → User shows as flagged/disqualified