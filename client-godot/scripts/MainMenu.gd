extends Control

@onready var next_button: Button = $MarginContainer/VBoxContainer/NextButton

func _ready() -> void:
	next_button.pressed.connect(_on_next_pressed)

func _on_next_pressed() -> void:
	get_tree().change_scene_to_file("res://scenes/OnboardingTest.tscn")
