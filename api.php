
<?php

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

function sendError($message, $status = 500) {
    http_response_code($status);
    echo json_encode(["error" => $message]);
    exit;
}

// Handle browser preflight requests
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    sendError("POST requests only.", 405);
}

// Get API key from server environment
$apiKey = getenv("GEMINI_API_KEY");

if (!$apiKey) {
    sendError("Gemini API key is not configured on the server.");
}

// Check certificate file
$caFile = __DIR__ . "/cacert.pem";

if (!file_exists($caFile) || !is_readable($caFile)) {
    sendError("cacert.pem is missing or cannot be read.");
}

// Read incoming message
$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    sendError("Invalid JSON request.", 400);
}

$message = trim($input["message"] ?? "");

if ($message === "") {
    sendError("Please enter a message.", 400);
}

if (strlen($message) > 30000) {
    sendError("Message is too long.", 400);
}

// Gemini model
$model = "gemini-3.8-flash";

$url = "https://generativelanguage.googleapis.com/v1beta/models/"
     . $model . ":generateContent";

// Gemini request
$payload = [
    "system_instruction" => [
        "parts" => [[
            "text" => "You are ORBIT, a helpful, intelligent, friendly personal AI assistant. Answer naturally, clearly and accurately."
        ]]
    ],
    "contents" => [[
        "role" => "user",
        "parts" => [[
            "text" => $message
        ]]
    ]]
];

$jsonPayload = json_encode($payload);

if ($jsonPayload === false) {
    sendError("Could not prepare the Gemini request.");
}

// Configure HTTPS certificate verification
$context = stream_context_create([
    "http" => [
        "method" => "POST",
        "header" =>
            "Content-Type: application/json\r\n" .
            "x-goog-api-key: " . $apiKey . "\r\n",
        "content" => $jsonPayload,
        "timeout" => 60,
        "ignore_errors" => true
    ],
    "ssl" => [
        "cafile" => $caFile,
        "verify_peer" => true,
        "verify_peer_name" => true
    ]
]);

$response = @file_get_contents(
    $url,
    false,
    $context
);

if ($response === false) {
    sendError(
        "Could not connect to Gemini. Check PHP HTTPS support and cacert.pem.",
        502
    );
}

// Read HTTP response status
$status = 0;

if (isset($http_response_header[0]) &&
    preg_match('/\s(\d{3})\s/', $http_response_header[0], $matches)) {
    $status = (int)$matches[1];
}

$data = json_decode($response, true);

if (!is_array($data)) {
    sendError("Gemini returned an invalid response.", 502);
}

if ($status < 200 || $status >= 300 || isset($data["error"])) {
    $errorMessage = $data["error"]["message"] ?? "Gemini request failed.";
    sendError($errorMessage, 502);
}

$reply = $data["candidates"][0]["content"]["parts"][0]["text"] ?? null;

if (!$reply) {
    sendError("Gemini returned no text. Try another message.", 502);
}

// Successful response
echo json_encode([
    "reply" => $reply
], JSON_UNESCAPED_UNICODE);

?>
