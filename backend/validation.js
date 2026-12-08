
const { z } = require("zod");

// Signup validation
const signupSchema = z.object({
    username: z.string()
        .trim()
        .min(3, "Username must contain at least 3 characters")
        .max(50, "Username cannot exceed 50 characters"),

    emailid: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(200, "Email is too long")
        .transform(email => email.toLowerCase()),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(72, "Password is too long")
});

// Signin validation
const signinSchema = z.object({
    emailid: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(200, "Email is too long")
        .transform(email => email.toLowerCase()),

    password: z.string()
        .min(1, "Password is required")
        .max(72, "Password is too long")
});


// Middleware to validate request body
const validate = (schema) => {
    return (req, res, next) => {

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        req.body = result.data;

        next();
    };
};

    
module.exports = {
    signupSchema,
    signinSchema,
    validate
};
