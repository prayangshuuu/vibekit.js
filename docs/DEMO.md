# Demo

1. Open the homepage. Create two accounts using synthetic addresses. The local app signs users in immediately. A hosted app sends verification links.
2. As the first account, open **Support tickets** and submit a question. Open the resulting conversation.
3. On the second account, open **Account** and enroll an authenticator. Stop the local dev server, run `npm run admin:grant -- <second-account-email>`, and restart the server. Sign in as that account in another browser profile and complete the authenticator challenge.
4. Open **Admin**, reply to the ticket and mark it resolved. Return to the first profile and refresh the ticket to see the response and status.
5. Open **Account** to change the display name or manage the password and two-factor authentication.
