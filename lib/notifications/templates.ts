export const generateFoodBridgeEmail = (title: string, message: string, ctaText?: string, ctaLink?: string) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #F7F6F2;
      margin: 0;
      padding: 0;
      color: #141916;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background: #FFFFFF;
      border: 1px solid #E3E0D8;
      border-radius: 8px;
      overflow: hidden;
    }
    .header {
      background-color: #FFFFFF;
      border-bottom: 1px solid #E3E0D8;
      padding: 20px 24px;
    }
    .header h1 {
      color: #183D2D;
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 32px 24px;
    }
    .title {
      font-size: 20px;
      font-weight: 600;
      margin-top: 0;
      color: #141916;
      font-family: Georgia, 'Times New Roman', serif;
    }
    .message {
      font-size: 16px;
      line-height: 1.6;
      color: #4E5651;
      margin-bottom: 24px;
    }
    .cta-container {
      text-align: center;
      margin-top: 32px;
    }
    .cta-button {
      background-color: #183D2D;
      color: #FFFFFF;
      font-weight: 600;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 8px;
      display: inline-block;
    }
    .footer {
      background-color: #F7F6F2;
      border-top: 1px solid #E3E0D8;
      padding: 16px 24px;
      text-align: center;
      font-size: 12px;
      color: #5F6762;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>FoodBridge</h1>
    </div>
    <div class="content">
      <h2 class="title">${title}</h2>
      <div class="message">${message.replace(/\n/g, '<br/>')}</div>
      ${ctaText && ctaLink ? `
      <div class="cta-container">
        <a href="${ctaLink}" class="cta-button">${ctaText}</a>
      </div>
      ` : ''}
    </div>
    <div class="footer">
      <p>FoodBridge - Connecting surplus food with those in need.</p>
      <p>This is an automated message, please do not reply directly.</p>
    </div>
  </div>
</body>
</html>
`;

export const verificationStatusEmail = (orgName: string, status: 'APPROVED' | 'REJECTED', reason?: string) => {
  const title = status === 'APPROVED' ? 'Organization Verified' : 'Verification Update';
  const message = status === 'APPROVED' 
    ? `Hello ${orgName},\n\nGood news! Your organization has been successfully verified on FoodBridge. You can now participate in our network.\n\nThank you for joining our mission to reduce food waste.`
    : `Hello ${orgName},\n\nRegarding your verification request on FoodBridge, we have an update. Unfortunately, we could not approve your request at this time.\n\nReason: ${reason || 'Please contact support for more details.'}`;
  const ctaText = status === 'APPROVED' ? 'Go to Dashboard' : undefined;
  const ctaLink = status === 'APPROVED' ? 'https://foodbridge.example.com/dashboard' : undefined;
  
  return generateFoodBridgeEmail(title, message, ctaText, ctaLink);
};

export const matchAcceptedEmail = (ngoName: string, foodName: string, pickupTime: string, pickupAddress: string) => {
  const title = 'Donation Match Accepted';
  const message = `Great news! Your donation for "${foodName}" has been accepted by ${ngoName}.\n\nPlease ensure the food is ready for pickup by ${pickupTime} at ${pickupAddress}.`;
  return generateFoodBridgeEmail(title, message, 'View Details', 'https://foodbridge.example.com/dashboard');
};

export const expiryAlertEmail = (foodName: string, timeRemaining: string) => {
  const title = 'Urgent: Donation Expiring Soon';
  const message = `Your donation "${foodName}" is expiring in ${timeRemaining}. If it has not been picked up yet, please take necessary action to ensure food safety.`;
  return generateFoodBridgeEmail(title, message, 'View Donation', 'https://foodbridge.example.com/dashboard');
};

