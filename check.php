
<?php
header("Content-Type: text/plain");

echo "PHP VERSION: " . PHP_VERSION . "\n\n";

echo "OpenSSL CA file: ";
var_export(ini_get("openssl.cafile"));
echo "\n";

echo "cURL CA file: ";
var_export(ini_get("curl.cainfo"));
echo "\n\n";

$paths = [
    "/data/data/com.termux/files/usr/etc/tls/cert.pem",
    "/etc/ssl/certs/ca-certificates.crt",
    "/etc/ssl/cert.pem"
];

foreach ($paths as $path) {
    echo $path . " : ";
    echo file_exists($path) && is_readable($path)
        ? "EXISTS AND READABLE"
        : "NOT AVAILABLE";
    echo "\n";
}
?>