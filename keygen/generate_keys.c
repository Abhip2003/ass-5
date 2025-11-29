#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <oqs/oqs.h>

#define KEM_ALG "ML-KEM-768"

void print_base64(const uint8_t* data, size_t len) {
    const char* base64_chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    for (size_t i = 0; i < len; i += 3) {
        uint32_t octet_a = i < len ? data[i] : 0;
        uint32_t octet_b = i + 1 < len ? data[i + 1] : 0;
        uint32_t octet_c = i + 2 < len ? data[i + 2] : 0;
        uint32_t triple = (octet_a << 16) + (octet_b << 8) + octet_c;
        
        putchar(base64_chars[(triple >> 18) & 0x3F]);
        putchar(base64_chars[(triple >> 12) & 0x3F]);
        putchar(i + 1 < len ? base64_chars[(triple >> 6) & 0x3F] : '=');
        putchar(i + 2 < len ? base64_chars[triple & 0x3F] : '=');
    }
}

int save_key_to_file(const char* filename, const uint8_t* key, size_t key_len) {
    FILE* fp = fopen(filename, "wb");
    if (fp == NULL) {
        fprintf(stderr, "Error: Cannot open file %s\n", filename);
        return -1;
    }
    
    size_t written = fwrite(key, 1, key_len, fp);
    fclose(fp);
    
    if (written != key_len) {
        fprintf(stderr, "Error: Failed to write complete key\n");
        return -1;
    }
    
    return 0;
}

int main(int argc, char* argv[]) {
    if (argc != 2) {
        fprintf(stderr, "Usage: %s \n", argv[0]);
        return 1;
    }

    const char* username = argv[1];
    
    // Create keys directory if it doesn't exist
    mkdir("keys", 0700);
    
    // Initialize KEM
    OQS_KEM* kem = OQS_KEM_new(KEM_ALG);
    if (kem == NULL) {
        fprintf(stderr, "Error: %s not supported\n", KEM_ALG);
        return 1;
    }

    printf("Generating %s keypair for user: %s\n", KEM_ALG, username);
    printf("Public key size: %zu bytes\n", kem->length_public_key);
    printf("Secret key size: %zu bytes\n", kem->length_secret_key);

    // Allocate memory for keys
    uint8_t* public_key = malloc(kem->length_public_key);
    uint8_t* secret_key = malloc(kem->length_secret_key);
    
    if (public_key == NULL || secret_key == NULL) {
        fprintf(stderr, "Error: Memory allocation failed\n");
        OQS_KEM_free(kem);
        return 1;
    }

    // Generate keypair
    if (OQS_KEM_keypair(kem, public_key, secret_key) != OQS_SUCCESS) {
        fprintf(stderr, "Error: Keypair generation failed\n");
        OQS_KEM_free(kem);
        free(public_key);
        free(secret_key);
        return 1;
    }

    // Create filenames
    char pub_filename[256];
    char sec_filename[256];
    snprintf(pub_filename, sizeof(pub_filename), "keys/%s_public.key", username);
    snprintf(sec_filename, sizeof(sec_filename), "keys/%s_secret.key", username);

    // Save keys to files
    if (save_key_to_file(pub_filename, public_key, kem->length_public_key) != 0) {
        fprintf(stderr, "Error: Failed to save public key\n");
        OQS_KEM_free(kem);
        free(public_key);
        free(secret_key);
        return 1;
    }

    if (save_key_to_file(sec_filename, secret_key, kem->length_secret_key) != 0) {
        fprintf(stderr, "Error: Failed to save secret key\n");
        OQS_KEM_free(kem);
        free(public_key);
        free(secret_key);
        return 1;
    }

    printf("\n✓ Keys generated successfully!\n");
    printf("Public key saved to: %s\n", pub_filename);
    printf("Secret key saved to: %s\n", sec_filename);
    
    printf("\n📋 Public Key (Base64 - for registration):\n");
    print_base64(public_key, kem->length_public_key);
    printf("\n");

    // Cleanup - zero out secret key before freeing
    OQS_MEM_secure_free(secret_key, kem->length_secret_key);
    free(public_key);
    OQS_KEM_free(kem);

    printf("\n⚠️  IMPORTANT SECURITY NOTES:\n");
    printf("   1. Store your secret key (%s) securely\n", sec_filename);
    printf("   2. Never share your secret key with anyone\n");
    printf("   3. Use the public key for registration\n");
    printf("   4. Backup both keys in a secure location\n");
    printf("   5. Add keys/ directory to .gitignore\n\n");

    return 0;
}