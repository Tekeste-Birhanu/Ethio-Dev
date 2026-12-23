export function registrationVerificationErrorResponse(error) {
  if (error?.code === "P2002") {
    return {
      status: 409,
      body: {
        error: {
          code: "USERNAME_IN_USE",
          message:
            "This username is already in use. Start signup again with a different username.",
        },
      },
    };
  }

  if (error?.code === "REGISTRATION_EXPIRED" || error?.code === "P2025") {
    return {
      status: 410,
      body: {
        error: {
          code: "REGISTRATION_EXPIRED",
          message:
            "This signup is no longer valid. Start again to request a new code.",
        },
      },
    };
  }

  if (error?.code === "EMAIL_ALREADY_VERIFIED") {
    return {
      status: 409,
      body: {
        error: {
          code: "EMAIL_ALREADY_VERIFIED",
          message: "This email is already verified. Sign in to continue.",
        },
      },
    };
  }

  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not verify your email. Try again.",
      },
    },
  };
}
