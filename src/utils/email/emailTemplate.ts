export const getOTPEmailTemplate = (
  otp: string,
  purpose: "email-verification" | "password-reset",
): string => {
  const title =
    purpose === "email-verification"
      ? "Verify Your Email"
      : "Reset Your Password";

  const message =
    purpose === "email-verification"
      ? "Use the code below to verify your email address."
      : "Use the code below to reset your password.";

  return `
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>${title}</title>
            </head>
            <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
                <div style="max-width: 500px; margin: auto; background: white; padding: 30px; border-radius: 10px;">
                    <h2 style="color: #333;">${title}</h2>

                    <p style="color: #555;">${message}</p>

                    <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 20px; background: #f4f4f4; border-radius: 8px;">
                        ${otp}
                    </div>

                    <p style="color: #777;">
                        This code expires in 5 minutes.
                    </p>

                    <p style="color: #999; font-size: 12px;">
                        If you did not request this action, please ignore this email.
                    </p>
                </div>
            </body>
        </html>
    `;
};
