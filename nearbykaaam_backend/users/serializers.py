import re

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "role",
            "phone_number",
            "is_verified",
            "created_at",
        )
        read_only_fields = ("id", "is_verified", "created_at")


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("full_name", "email", "phone_number")

    def validate_email(self, value):
        email = value.strip().lower()
        user = self.instance
        if user and user.email.lower() == email:
            return email
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate_phone_number(self, value):
        digits = re.sub(r"\D", "", value or "")
        if not digits:
            raise serializers.ValidationError("Phone number is required.")
        if len(digits) != 10:
            raise serializers.ValidationError("Phone number must be exactly 10 digits.")
        return digits


class SignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ("email", "password", "full_name", "role", "phone_number")
        extra_kwargs = {
            "email": {"error_messages": {"required": "Email is required."}},
            "full_name": {"error_messages": {"required": "Full name is required."}},
            "role": {
                "error_messages": {
                    "required": "Choose either customer or provider.",
                    "invalid_choice": "Role must be either customer or provider.",
                }
            },
        }

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return email

    def validate_password(self, value):
        try:
            validate_password(value)
        except Exception as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)

        if user.role == User.Role.PROVIDER:
            from providers.models import ProviderProfile

            ProviderProfile.objects.get_or_create(user=user)

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        password = attrs["password"]
        request = self.context.get("request")

        user = authenticate(request=request, username=email, password=password)
        if not user:
            raise serializers.ValidationError(
                {"detail": "Invalid email or password."}
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"detail": "This account is currently disabled."}
            )

        attrs["user"] = user
        return attrs
