from rest_framework import serializers
from .models import Website, Analysis, Recommendation, SEORecommendation


class WebsiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Website
        fields = ["id", "url", "nom_site", "property_id", "property_name"]


class AnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Analysis
        fields = '__all__'


class RecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Recommendation
        fields = '__all__'


class SEORecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = SEORecommendation
        fields = '__all__'