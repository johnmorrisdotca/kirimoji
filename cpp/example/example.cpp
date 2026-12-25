#include <iostream>

#include <kirimoji.hpp>

int main() {
    const std::string text = "東京に行った。";
    for (const auto &word : kirimoji::split(text)) {
        std::cout << word.surface << '\t' << word.reading << '\t' << word.base << '\t' << kirimoji::pos_name(word.pos)
                  << '\n';
    }
    std::cout << kirimoji::read(text) << '\n';
    std::cout << kirimoji::read(text, kirimoji::Script::Latin) << '\n';
    std::cout << kirimoji::ruby_html("本を読む") << '\n';
}
